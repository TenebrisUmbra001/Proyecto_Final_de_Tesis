function cargar() {
    document.getElementById('tituloMunicipio').textContent = 'Cargando...';
    if (!municipioId) {
        document.getElementById('tituloMunicipio').textContent = 'Selecciona un municipio desde el mapa';
        return true;
    }
    fetch('/api/topologia/db/' + encodeURIComponent(municipioId), { credentials: 'same-origin' })
        .then(function (r) {
            if (r.status === 404) return { nombre: nombreMunicipioActual || 'Nuevo municipio', unidades: [], conexiones: [] };
            if (!r.ok) throw new Error('Error al cargar: ' + r.status);
            return r.json();
        })
        .then(function (data) {
            datos = data;
            datos.unidades = datos.unidades || [];
            datos.conexiones = datos.conexiones || [];
            if (nombreMunicipioActual && (!datos.nombre || datos.nombre === 'Nuevo municipio' || datos.nombre === 'Sin nombre')) {
                datos.nombre = nombreMunicipioActual;
                guardar();
            }
            document.getElementById('tituloMunicipio').textContent = 'Información : ' + datos.nombre;
            renderizar();
            if (window.intervalAnimacion) clearInterval(window.intervalAnimacion);
            if (window.intervalEstados) clearInterval(window.intervalEstados);
            window.intervalAnimacion = iniciarAnimacionConexiones();
            cargarEstados();
            window.intervalEstados = setInterval(cargarEstados, 30000);
            if (enfocarIdInicial) setTimeout(function () { enfocarEquipo(enfocarIdInicial); }, 300);
        })
        .catch(function (e) {
            console.error('Error cargando topología:', e);
            alert('Error al cargar la topología desde el servidor. Revisa la conexión.');
        });
    return true;
}

function guardar() {
    fetch('/api/topologia/db/' + encodeURIComponent(municipioId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(datos)
    })
        .then(function (r) { if (!r.ok) throw new Error('Error al guardar'); return r.json(); })
        .then(function () {
            var ind = document.getElementById('indicadorGuardado');
            ind.textContent = '✔ Guardado en BD';
            setTimeout(function () { ind.textContent = ''; }, 1500);
        })
        .catch(function (e) {
            console.error('Error guardando en BD:', e);
            var ind = document.getElementById('indicadorGuardado');
            ind.textContent = '❌ Error al guardar';
            setTimeout(function () { ind.textContent = ''; }, 3000);
        });
}

// 🌐 Capa geo (curvas de globales)
function cargarCapaGeo() {
    fetch('/api/geo/capa', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (c) { if (c) { CAPA_GEO = { locks: c.locks || {}, pos: c.pos || {}, curvas: c.curvas || {} }; dibujarConexiones(); } })
        .catch(function () { });
}
function guardarCurvaGlobal(id) {
    fetch('/api/geo/enlace/' + encodeURIComponent(id), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ locked: !!CAPA_GEO.locks[id], puntos: CAPA_GEO.curvas[id] || [] })
    }).catch(function (e) { console.error('Error guardando curva global:', e); });
}
function getPuntosCon(con, esGlobal) { return esGlobal ? (CAPA_GEO.curvas[con.id] || []) : (con.puntosControl || []); }
function setPuntosCon(con, esGlobal, arr) {
    if (esGlobal) { if (arr && arr.length) CAPA_GEO.curvas[con.id] = arr; else delete CAPA_GEO.curvas[con.id]; }
    else { if (arr && arr.length) con.puntosControl = arr; else delete con.puntosControl; }
}

function cargarEstados() {
    fetch('/api/estados', { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (data) { estadosRemotos = data || {}; actualizarIndicadores(); dibujarConexiones(); renderListado(); })
        .catch(function () { });
}

function actualizarIndicadores() {
    var lista = listaActual();
    for (var i = 0; i < lista.length; i++) {
        var obj = lista[i];
        var el = document.querySelector('.elemento[data-id="' + obj.id + '"]');
        if (!el) continue;
        var dot = el.querySelector('.estado-indicador');
        if (!dot) continue;
        var st = estadoDe(obj.id) || 'desconocido';
        dot.className = 'estado-indicador estado-' + st;
        dot.title = 'Estado: ' + st;
    }
}

function esIpPlaceholder(ip) {
    if (!ip || !ip.trim()) return true;
    var t = ip.trim();
    return t === '1.1.1.1' || t === '0.0.0.0' || t === '255.255.255.255' || t.indexOf('127.') === 0;
}
function validarIP(ip) {
    var partes = ip.split('.');
    if (partes.length !== 4) return false;
    for (var i = 0; i < 4; i++) {
        if (!/^\d{1,3}$/.test(partes[i])) return false;
        var n = parseInt(partes[i], 10);
        if (n < 0 || n > 255) return false;
    }
    return true;
}
function ipYaExiste(ip, excluirId) {
    if (esIpPlaceholder(ip)) return false;
    function revisarObj(obj) {
        if (obj.id === excluirId) return false;
        if (obj.ip && obj.ip === ip) return true;
        var hijos = hijosDe(obj);
        for (var j = 0; j < hijos.length; j++) if (revisarObj(hijos[j])) return true;
        return false;
    }
    for (var u = 0; u < datos.unidades.length; u++) if (revisarObj(datos.unidades[u])) return true;
    return false;
}
function buscarConexionDe(id, excluirConId) {
    for (var i = 0; i < datos.conexiones.length; i++) {
        var c = datos.conexiones[i];
        if (c.id === excluirConId) continue;
        if (c.desde === id || c.hasta === id) return c;
    }
    return null;
}
function pcYaConectada(pcId, excluirConId) { return buscarConexionDe(pcId, excluirConId) !== null; }

// 🔧 FIX: la ocupación de puerto es POR MEDIO. FO p1 y Ethernet p1 son
// espacios de numeración independientes y pueden coexistir en el mismo switch.
function puertoUsadoEnEquipo(equipoId, puerto, excluirConId, medio) {
    if (puerto == null || isNaN(puerto)) return false;
    for (var i = 0; i < datos.conexiones.length; i++) {
        var c = datos.conexiones[i];
        if (c.id === excluirConId) continue;
        if (medio && c.tipo !== medio) continue; // ← solo compara dentro del mismo medio
        if (c.desde === equipoId && c.puertoDesde === puerto) return true;
        if (c.hasta === equipoId && c.puertoHasta === puerto) return true;
    }
    return false;
}

function ubicacionActual() {
    var partes = [datos.nombre];
    for (var i = 0; i < ruta.length; i++) partes.push(ruta[i].nombre);
    return partes.join(' > ');
}
function opcionesVel(sel) {
    var h = '';
    for (var i = 0; i < VELOCIDADES.length; i++) h += '<option value="' + VELOCIDADES[i] + '"' + (VELOCIDADES[i] === sel ? ' selected' : '') + '>' + VELOCIDADES[i] + '</option>';
    return h;
}
function opcionesVelFiltradas(velMaxima, sel) {
    var max = VEL_MBPS[velMaxima] || 100000;
    var h = '';
    for (var i = 0; i < VELOCIDADES.length; i++) if (VEL_MBPS[VELOCIDADES[i]] <= max) h += '<option value="' + VELOCIDADES[i] + '"' + (VELOCIDADES[i] === sel ? ' selected' : '') + '>' + VELOCIDADES[i] + '</option>';
    return h;
}
function opcionesPrioridad(sel) {
    var selVal = sel || 'baja';
    return ['alta', 'media', 'baja'].map(function (p) { return '<option value="' + p + '"' + (selVal === p ? ' selected' : '') + '>' + p + '</option>'; }).join('');
}
function campo(label, nombreCampo, valor, tipo, readonly) {
    return '<label>' + label + '</label><input type="' + (tipo || 'text') + '" data-campo="' + nombreCampo + '" value="' + esc(valor == null ? '' : valor) + '"' + (readonly ? ' readonly' : '') + '>';
}
function sumarPuertoEnUso(obj, medio, delta) {
    if (!obj) return;
    if (obj.tipo === 'switch') {
        if (medio === 'FO') obj.puertos_fibra_en_uso = Math.max(0, (parseInt(obj.puertos_fibra_en_uso, 10) || 0) + delta);
        else obj.puertos_ethernet_en_uso = Math.max(0, (parseInt(obj.puertos_ethernet_en_uso, 10) || 0) + delta);
    }
    if (obj.tipo === 'modem') obj.puerto_ethernet_en_uso = Math.max(0, (parseInt(obj.puerto_ethernet_en_uso, 10) || 0) + delta);
}
function puertoDisponible(obj, medio, puerto) {
    if (!obj || puerto == null || isNaN(puerto)) return true;
    if (obj.tipo === 'switch') { if (medio === 'FO') return puerto <= (obj.puertos_fibra || 0); return puerto <= (obj.puertos_ethernet || 0); }
    if (obj.tipo === 'modem') return puerto <= (obj.puerto_ethernet || 0);
    return true;
}
function puertosUsadosReales(obj) {
    var res = { fibraMax: 0, ethMax: 0, fibraCount: 0, ethCount: 0 };
    for (var i = 0; i < datos.conexiones.length; i++) {
        var c = datos.conexiones[i];
        var puerto = null;
        if (c.desde === obj.id) puerto = c.puertoDesde;
        else if (c.hasta === obj.id) puerto = c.puertoHasta;
        else continue;
        if (c.tipo === 'FO') { res.fibraCount++; if (puerto && puerto > res.fibraMax) res.fibraMax = puerto; }
        else { res.ethCount++; if (puerto && puerto > res.ethMax) res.ethMax = puerto; }
    }
    return res;
}
function maxVelocidadConexiones(obj) {
    var max = 0;
    for (var i = 0; i < datos.conexiones.length; i++) {
        var c = datos.conexiones[i];
        if (c.desde === obj.id || c.hasta === obj.id) { var v = VEL_MBPS[c.velocidad] || 0; if (v > max) max = v; }
    }
    return max;
}