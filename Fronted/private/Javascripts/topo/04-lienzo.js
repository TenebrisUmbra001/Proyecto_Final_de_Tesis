function aplicarPermisos() {
    var btnCon = document.getElementById('btnConectar');
    if (btnCon) btnCon.style.display = puedeEditar() ? '' : 'none';
    var estado = document.getElementById('estadoConexion');
    if (estado && !puedeEditar()) estado.textContent = '👁️ Modo lectura (solo consulta)';
    actualizarBarraAgregar();
    renderListado();
}

function enfocarEquipo(id) {
    var r = buscarConPadres(id);
    if (!r) return;
    ruta = r.padres;
    renderizar();
    seleccionar(r.obj);
    var el = document.querySelector('.elemento[data-id="' + id + '"]');
    if (el) { el.style.boxShadow = '0 0 0 4px #f39c12'; setTimeout(function () { el.style.boxShadow = ''; }, 3000); }
}

function renderizar() {
    var lienzo = document.getElementById('lienzo');
    lienzo.innerHTML = '';
    var lista = listaActual();
    for (var i = 0; i < lista.length; i++) lienzo.appendChild(crearNodo(lista[i]));

    var svg = document.createElementNS(SVGNS, 'svg');
    svg.id = 'capa-conexiones';
    svg.setAttribute('width', '3000');
    svg.setAttribute('height', '2000');
    svg.setAttribute('pointer-events', 'none');
    svg.style.position = 'absolute';
    svg.style.top = '0'; svg.style.left = '0'; svg.style.zIndex = '5';
    lienzo.appendChild(svg);

    dibujarConexiones();
    actualizarMigas();
    actualizarBarraAgregar();
    actualizarContador();
    marcarSeleccion();
    marcarOrigen();
    renderListado();
}

function crearNodo(obj) {
    var el = document.createElement('div');
    el.className = 'elemento ' + obj.tipo;
    el.setAttribute('data-id', obj.id);
    el.style.left = obj.x + 'px';
    el.style.top = obj.y + 'px';
    el.style.width = obj.width + 'px';
    el.style.height = obj.height + 'px';
    if (esContenedor(obj.tipo)) el.title = '1 clic: seleccionar / arrastrar — Doble clic: entrar — Clic derecho: menú';

    var label = document.createElement('span');
    label.className = 'etiqueta';
    label.textContent = (ICONOS[obj.tipo] || '') + ' ' + (obj.descripcion || obj.nombre || '');
    el.appendChild(label);

    if (obj.ip) {
        var ip = document.createElement('span');
        ip.className = 'ip'; ip.textContent = obj.ip;
        el.appendChild(ip);
    }

    var handle = null;
    if (puedeEditar()) { handle = document.createElement('div'); handle.className = 'handle'; el.appendChild(handle); }

    if (esEquipo(obj.tipo) || esServicio(obj.tipo) || esPC(obj.tipo)) {
        var st = estadoDe(obj.id) || 'desconocido';
        var dot = document.createElement('span');
        dot.className = 'estado-indicador estado-' + st;
        dot.title = 'Estado: ' + st;
        el.appendChild(dot);
    }
    if (esEquipo(obj.tipo)) {
        var dotGlobal = document.createElement('span');
        dotGlobal.className = 'conexion-global-indicador';
        dotGlobal.textContent = '🔗';
        dotGlobal.title = 'Puede tener conexión a otro municipio';
        dotGlobal.style.marginLeft = '4px'; dotGlobal.style.fontSize = '14px'; dotGlobal.style.cursor = 'help';
        el.appendChild(dotGlobal);
    }

    el.addEventListener('mousedown', function (e) {
        e.stopPropagation();
        cerrarCtx();
        if (modoConexion) {
            if (esContenedor(obj.tipo)) {
                document.getElementById('estadoConexion').textContent = 'Doble clic para entrar en ' + (obj.descripcion || obj.nombre) + ' y elegir un equipo o PC';
                return;
            }
            manejarClickConexion(obj);
            return;
        }
        if (handle && e.target === handle) {
            redimension = { obj: obj, el: el, startX: e.clientX, startY: e.clientY, w: obj.width, h: obj.height };
        } else {
            seleccionar(obj);
            if (puedeEditar()) arrastre = { obj: obj, el: el, startX: e.clientX, startY: e.clientY, x: obj.x, y: obj.y, moved: false };
        }
    });

    el.addEventListener('dblclick', function (e) {
        e.stopPropagation();
        if (esContenedor(obj.tipo)) { ruta.push(obj); seleccion = null; renderizar(); panelVacio(); }
    });

    el.addEventListener('contextmenu', function (e) {
        e.preventDefault(); e.stopPropagation();
        ctxElemento(e, obj);
    });

    return el;
}

function marcarSeleccion() {
    var els = document.querySelectorAll('.elemento');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('seleccionado');
    if (seleccion) {
        var el = document.querySelector('.elemento[data-id="' + seleccion.id + '"]');
        if (el) el.classList.add('seleccionado');
    }
}
function marcarOrigen() {
    var els = document.querySelectorAll('.elemento');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('origen-conexion');
    if (conexionOrigen) {
        var el = document.querySelector('.elemento[data-id="' + conexionOrigen.id + '"]');
        if (el) el.classList.add('origen-conexion');
    }
}

function toggleModoConexion() {
    modoConexion = !modoConexion;
    conexionOrigen = null;
    var btn = document.getElementById('btnConectar');
    var estado = document.getElementById('estadoConexion');
    if (modoConexion) { btn.classList.add('activo'); estado.textContent = 'Modo conexión: selecciona el ORIGEN'; }
    else { btn.classList.remove('activo'); estado.textContent = ''; }
    marcarOrigen();
}

function manejarClickConexion(obj) {
    var estado = document.getElementById('estadoConexion');
    if (!conexionOrigen) {
        conexionOrigen = obj;
        estado.textContent = 'Origen: ' + (obj.descripcion || obj.nombre) + ' — ahora selecciona el DESTINO';
    } else if (conexionOrigen.id === obj.id) {
        conexionOrigen = null;
        estado.textContent = 'Modo conexión: selecciona el ORIGEN';
    } else {
        var origen = conexionOrigen;
        conexionOrigen = null;
        estado.textContent = '';
        mostrarFormularioConexion(origen, obj);
    }
    marcarOrigen();
}

function actualizarMigas() {
    var cont = document.getElementById('migas');
    var html = '<span class="miga" data-idx="-1">🗺️ ' + esc(datos.nombre) + '</span>';
    for (var i = 0; i < ruta.length; i++) html += '<span class="sep">›</span><span class="miga" data-idx="' + i + '">' + (ICONOS[ruta[i].tipo] || '') + ' ' + esc(ruta[i].descripcion || ruta[i].nombre) + '</span>';
    cont.innerHTML = html;
    var migas = cont.querySelectorAll('.miga');
    for (var j = 0; j < migas.length - 1; j++) {
        migas[j].addEventListener('click', function () {
            var idx = parseInt(this.getAttribute('data-idx'), 10);
            ruta = ruta.slice(0, idx + 1);
            seleccion = null;
            renderizar(); panelVacio();
        });
    }
}

function padreParaCrear(tipo) {
    if (tipo === 'unidad') return null;
    if (tipo === 'edificio') return ruta[0] || null;
    if (tipo === 'local') return ruta.length >= 2 ? ruta[ruta.length - 1] : null;
    return ruta.length >= 3 ? ruta[ruta.length - 1] : null;
}

function actualizarBarraAgregar() {
    var barra = document.getElementById('barra-agregar');
    if (!puedeEditar()) { barra.innerHTML = '<p style="color:#9fb3c8;font-size:12px;padding:10px;">👁️ Modo lectura: tu rol solo puede consultar.</p>'; return; }
    var html = '';
    if (ruta.length === 0) html = '<button class="btn-add" data-crear="unidad">+ Unidad</button>';
    if (ruta.length === 1) html = '<button class="btn-add" data-crear="edificio">+ Edificio</button>';
    if (ruta.length === 2) html = '<button class="btn-add" data-crear="local">+ Local</button>';
    if (ruta.length >= 3) html = '<button class="btn-add" data-crear="local">+ Sub-local</button><button class="btn-add" data-crear="equipo">+ Equipo de red</button><button class="btn-add" data-crear="servicio">+ Servicio</button><button class="btn-add" data-crear="pc">+ PC</button>';
    barra.innerHTML = html;
    var btns = barra.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
            var tipo = this.getAttribute('data-crear');
            mostrarFormulario(tipo, padreParaCrear(tipo));
        });
    }
}

function seleccionar(obj) {
    seleccion = obj;
    esperandoConfirmarEliminar = false;
    marcarSeleccion();
    mostrarPanel(obj);
    renderListado();
}
function panelVacio() {
    document.getElementById('panel-contenido').innerHTML = '<p class="aviso">Seleccione un elemento del lienzo</p>';
}

function mostrarPanel(obj) {
    var html = '<h3>' + (ICONOS[obj.tipo] || '') + ' ' + esc(obj.tipo.toUpperCase()) + '</h3>';
    if (esContenedor(obj.tipo)) {
        html += campo('Nombre', 'nombre', obj.nombre || obj.descripcion);
        html += '<p style="margin-top:10px;color:#9fb3c8;font-size:12px;">Doble clic en el elemento para ver su contenido.</p>';
        desgloseActual = recogerEquiposDe(obj, rutaBaseDe());
        var resumen = {};
        for (var d = 0; d < desgloseActual.length; d++) resumen[desgloseActual[d].tipo] = (resumen[desgloseActual[d].tipo] || 0) + 1;
        var resumenTxt = [];
        for (var rt in resumen) resumenTxt.push(resumen[rt] + ' ' + rt);
        html += '<p style="margin-top:8px;"><strong>' + esc(obj.tipo.toUpperCase()) + ': ' + esc(obj.descripcion || obj.nombre) + '</strong></p>';
        html += '<p><strong>Total equipos: ' + desgloseActual.length + '</strong>' + (resumenTxt.length ? ' (' + resumenTxt.join(' · ') + ')' : '') + '</p>';
        if (desgloseActual.length) {
            html += '<div style="margin:10px 0;"><button class="btn-add" id="btnExportarDatos" style="padding:6px 12px;font-size:13px;">📥 Exportar datos</button></div>';
            html += '<div style="max-height:280px;overflow:auto;border:1px solid #22375a;border-radius:4px;">';
            html += '<table style="width:100%;font-size:12px;border-collapse:collapse;">';
            html += '<tr style="background:#0f3460;color:#fff;"><th style="padding:4px;"></th><th style="padding:4px;text-align:left;">Descripción</th><th style="padding:4px;text-align:left;">PR</th></tr>';
            for (var fi = 0; fi < desgloseActual.length; fi++) {
                var fe = desgloseActual[fi];
                html += '<tr class="fila-equipo" data-idx="' + fi + '" style="cursor:pointer;border-bottom:1px solid #1a2b47;">' +
                    '<td style="padding:4px;">' + (ICONOS[fe.tipo] || '') + '</td>' +
                    '<td style="padding:4px;">' + esc(fe.descripcion) + '</td>' +
                    '<td style="padding:4px;">' + esc(fe.pr) + '</td></tr>';
            }
            html += '</table></div>';
            html += '<p style="font-size:11px;color:#9fb3c8;margin-top:6px;">Haz clic en un equipo para ver sus detalles (solo lectura).</p>';
        }
        if (puedeEditar()) html += '<button class="btn-del" id="btnEliminar">Eliminar</button>';
    }
    else if (esEquipo(obj.tipo) || esServicio(obj.tipo) || esPC(obj.tipo)) {
        html += '<p style="margin-top:8px;"><strong>' + esc(obj.descripcion || obj.nombre) + '</strong></p>';
        if (obj.ip) html += '<p>IP: ' + esc(obj.ip) + '</p>';
        if (obj.pr) html += '<p>PR: ' + esc(obj.pr) + '</p>';
        if (obj.tipo === 'switch') {
            html += '<p>Puertos fibra: ' + (obj.puertos_fibra_en_uso || 0) + '/' + (obj.puertos_fibra || 0) + ' — ethernet: ' + (obj.puertos_ethernet_en_uso || 0) + '/' + (obj.puertos_ethernet || 0) + '</p>';
            var tieneGestion = puedeEditar() && obj.ip && obj.tipo_gestion && obj.tipo_gestion !== 'No gestionable';
            if (tieneGestion) {
                var nombreSwitch = obj.descripcion || obj.nombre || '';
                html += '<div style="margin-top:10px;">';
                if (obj.tipo_gestion === 'SSH') html += '<button class="btn-add" id="btnAbrirSSH" style="background:#2c3e50;margin-right:8px;">🔐 Abrir SSH</button>';
                else if (obj.tipo_gestion === 'Web') html += '<button class="btn-add" id="btnAbrirWeb" style="background:#27ae60;margin-right:8px;">🌐 Abrir Admin Web</button>';
                else if (obj.tipo_gestion === 'Telnet') html += '<button class="btn-add" id="btnAbrirTelnet" style="background:#8e44ad;margin-right:8px;">📟 Abrir Telnet</button>';
                html += '</div>';
            }
        }
        html += '<p style="margin-top:6px;"><strong>Prioridad de alertas:</strong> ' + esc(obj.prioridad || 'baja') + '</p>';
        html += '<p style="margin-top:10px;color:#9fb3c8;font-size:12px;">' + (puedeEditar() ? 'Haz clic sobre el elemento (sin arrastrar) para editar sus datos.' : '👁️ Modo lectura: solo puedes consultar la información.') + '</p>';
        if (puedeEditar()) html += '<button class="btn-add" id="btnEditarModal">✏️ Editar datos</button>';
    }
    document.getElementById('panel-contenido').innerHTML = html;

    if (esEquipo(obj.tipo)) {
        fetch('/api/topologia/conexiones-equipo/' + encodeURIComponent(obj.id), { credentials: 'same-origin' })
            .then(function (r) { return r.json(); })
            .then(function (globals) {
                if (!globals || !globals.length) return;
                var panel = document.getElementById('panel-contenido');
                if (!panel) return;
                var bloque = '<div style="margin-top:12px;padding:10px;background:rgba(255,159,28,0.15);border-left:4px solid #ff9f1c;border-radius:4px;">';
                bloque += '<p style="margin:0 0 6px 0;"><strong>🔗 Conectado a otros municipios:</strong></p>';
                bloque += '<ul style="margin:0;padding-left:20px;font-size:12px;">';
                for (var g = 0; g < globals.length; g++) {
                    var c = globals[g];
                    var esOrigen = c.desde_id === obj.id;
                    var otroMun = esOrigen ? c.hasta_municipio_nombre : c.desde_municipio_nombre;
                    var otroMunId = esOrigen ? c.hasta_municipio_id : c.desde_municipio_id;
                    var otroEq = esOrigen ? c.hasta_id : c.desde_id;
                    bloque += '<li>' + esc(otroMun) + ' <button class="btn-add" style="padding:2px 8px;font-size:11px;" onclick="window.open(\'/private/topologia.html?municipio=' + encodeURIComponent(otroMunId) + '&enfocar=' + encodeURIComponent(otroEq) + '\', \'_blank\')">Ver →</button></li>';
                }
                bloque += '</ul></div>';
                panel.insertAdjacentHTML('beforeend', bloque);
            })
            .catch(function () { });
    }

    var filasEq = document.querySelectorAll('#panel-contenido .fila-equipo');
    for (var fe2 = 0; fe2 < filasEq.length; fe2++) {
        filasEq[fe2].addEventListener('click', function () {
            var idx = parseInt(this.getAttribute('data-idx'), 10);
            if (desgloseActual[idx]) abrirModalDetallesEquipo(desgloseActual[idx]);
        });
    }
    var bExp = document.getElementById('btnExportarDatos');
    if (bExp) bExp.addEventListener('click', abrirModalExportar);
    var btnEdit = document.getElementById('btnEditarModal');
    if (btnEdit) btnEdit.addEventListener('click', function () { mostrarModalEdicion(obj); });
    var nombreSwitch = obj.descripcion || obj.nombre || '';
    var btnSSH = document.getElementById('btnAbrirSSH');
    if (btnSSH) btnSSH.addEventListener('click', function () { abrirAccesoRemoto('ssh', obj.ip, nombreSwitch, obj.id); });
    var btnWeb = document.getElementById('btnAbrirWeb');
    if (btnWeb) btnWeb.addEventListener('click', function () { abrirAccesoRemoto('web', obj.ip, nombreSwitch); });
    var btnTelnet = document.getElementById('btnAbrirTelnet');
    if (btnTelnet) btnTelnet.addEventListener('click', function () { abrirAccesoRemoto('telnet', obj.ip, nombreSwitch); });
    var campoNombre = document.querySelector('#panel-contenido [data-campo="nombre"]');
    if (campoNombre) campoNombre.addEventListener('change', function () { obj.nombre = this.value; obj.descripcion = this.value; guardar(); renderizar(); });
    var btnDel = document.getElementById('btnEliminar');
    if (btnDel) {
        var confirmando = false;
        btnDel.addEventListener('click', function () {
            if (!confirmando) { confirmando = true; this.textContent = '¿Confirmar eliminación?'; this.style.background = 'red'; }
            else eliminarObjeto(obj);
        });
    }
    if (!puedeEditar()) {
        var solo = document.querySelectorAll('#panel-contenido input, #panel-contenido select, #panel-contenido textarea, #panel-contenido button');
        for (var s = 0; s < solo.length; s++) solo[s].disabled = true;
    }
}