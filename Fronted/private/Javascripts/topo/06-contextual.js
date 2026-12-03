function cerrarCtx() { var el = document.getElementById('ctxMenu'); if (el) el.hidden = true; }
function abrirCtx(e, items, tit) {
    var el = document.getElementById('ctxMenu');
    var h = tit ? '<div class="ctx-title">' + esc(tit) + '</div>' : '';
    items.forEach(function (it) {
        if (it === '-') { h += '<div class="ctx-sep"></div>'; return; }
        h += '<button type="button" class="ctx-item ' + (it.cls || '') + '"' + (it.dis ? ' disabled' : '') + ' data-k="' + esc(it.k) + '"><span class="ci">' + it.i + '</span><span>' + esc(it.t) + '</span></button>';
    });
    el.innerHTML = h; el.hidden = false;
    var r = el.getBoundingClientRect();
    el.style.left = Math.min(e.clientX, window.innerWidth - r.width - 10) + 'px';
    el.style.top = Math.min(e.clientY, window.innerHeight - r.height - 10) + 'px';
    el.querySelectorAll('.ctx-item').forEach(function (b) {
        b.addEventListener('click', function () {
            var k = this.getAttribute('data-k'); cerrarCtx();
            var it = items.filter(function (z) { return z !== '-' && z.k === k; })[0];
            if (it && it.fn) it.fn();
        });
    });
}
function ctxElemento(e, obj) {
    var it = [];
    if (esContenedor(obj.tipo)) {
        it.push({ k: 'enter', i: '↘', t: 'Entrar en ' + (obj.descripcion || obj.nombre), fn: function () { ruta.push(obj); seleccion = null; renderizar(); panelVacio(); } });
    }
    if (puedeEditar()) {
        it.push({ k: 'edit', i: '✏️', t: 'Editar datos', fn: function () { seleccionar(obj); mostrarModalEdicion(obj); } });
        it.push({ k: 'con', i: '🔌', t: 'Conectar desde aquí', fn: function () { if (!modoConexion) toggleModoConexion(); manejarClickConexion(obj); } });
        if (esContenedor(obj.tipo)) {
            it.push('-');
            if (obj.tipo === 'unidad') it.push({ k: 'c1', i: '🏬', t: 'Crear edificio dentro', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('edificio', obj); } });
            if (obj.tipo === 'edificio') it.push({ k: 'c2', i: '🚪', t: 'Crear local dentro', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('local', obj); } });
            if (obj.tipo === 'local') {
                it.push({ k: 'c3', i: '🚪', t: 'Crear sub-local', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('local', obj); } });
                it.push({ k: 'c4', i: '🔀', t: 'Crear equipo de red', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('equipo', obj); } });
                it.push({ k: 'c5', i: '💻', t: 'Crear servicio', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('servicio', obj); } });
                it.push({ k: 'c6', i: '🖥️', t: 'Crear PC', fn: function () { ruta.push(obj); renderizar(); mostrarFormulario('pc', obj); } });
            }
            it.push('-');
            it.push({ k: 'exp', i: '📥', t: 'Exportar inventario', fn: function () { seleccion = obj; desgloseActual = recogerEquiposDe(obj, rutaBaseDe()); abrirModalExportar(); } });
        }
        it.push('-');
        it.push({ k: 'del', i: '🗑', t: 'Eliminar', cls: 'del', fn: function () { seleccionar(obj); mostrarModalEdicion(obj); setTimeout(function () { var b = document.getElementById('btnEliminarModal'); if (b) b.click(); }, 50); } });
    } else {
        it.push({ k: 'view', i: '👁️', t: 'Ver propiedades', fn: function () { seleccionar(obj); } });
    }
    abrirCtx(e, it, (ICONOS[obj.tipo] || '') + ' ' + (obj.descripcion || obj.nombre));
}
function ctxLienzo(e) {
    var it = [];
    if (puedeEditar()) {
        if (ruta.length === 0) it.push({ k: 'u', i: '🏢', t: 'Crear unidad', fn: function () { mostrarFormulario('unidad', null); } });
        if (ruta.length === 1) it.push({ k: 'e', i: '🏬', t: 'Crear edificio', fn: function () { mostrarFormulario('edificio', padreParaCrear('edificio')); } });
        if (ruta.length === 2) it.push({ k: 'l', i: '🚪', t: 'Crear local', fn: function () { mostrarFormulario('local', padreParaCrear('local')); } });
        if (ruta.length >= 3) {
            it.push({ k: 'sl', i: '🚪', t: 'Crear sub-local', fn: function () { mostrarFormulario('local', padreParaCrear('local')); } });
            it.push({ k: 'eq', i: '🔀', t: 'Crear equipo de red', fn: function () { mostrarFormulario('equipo', padreParaCrear('equipo')); } });
            it.push({ k: 'sv', i: '💻', t: 'Crear servicio', fn: function () { mostrarFormulario('servicio', padreParaCrear('servicio')); } });
            it.push({ k: 'pc', i: '🖥️', t: 'Crear PC', fn: function () { mostrarFormulario('pc', padreParaCrear('pc')); } });
        }
        it.push('-');
        it.push({ k: 'con', i: '🔌', t: modoConexion ? 'Salir de modo conexión' : 'Modo conexión', fn: toggleModoConexion });
    }
    if (ruta.length) it.push({ k: 'up', i: '⬆', t: 'Subir un nivel', fn: function () { ruta.pop(); seleccion = null; renderizar(); panelVacio(); } });
    abrirCtx(e, it, ruta.length ? (ruta[ruta.length - 1].descripcion || ruta[ruta.length - 1].nombre) : datos.nombre);
}
function ctxConexion(e, con) {
    var it = [{ k: 'prop', i: 'ℹ️', t: 'Propiedades', fn: function () { conexionSeleccionada = con.id; dibujarConexiones(); mostrarPanelConexion(con); } }];
    if (puedeEditar()) {
        it.push({
            k: 'pt', i: '➕', t: 'Añadir punto de curva aquí', fn: function () {
                if (!con.puntosControl) con.puntosControl = [];
                var svg = document.getElementById('capa-conexiones');
                var rect = svg.getBoundingClientRect();
                var x = e.clientX - rect.left, y = e.clientY - rect.top;
                con.puntosControl.push([x, y]);
                conexionSeleccionada = con.id;
                guardar(); dibujarConexiones();
            }
        });
        it.push({ k: 'straight', i: '〰️', t: 'Enderezar', dis: !(con.puntosControl && con.puntosControl.length), fn: function () { delete con.puntosControl; guardar(); dibujarConexiones(); } });
        it.push('-');
        it.push({ k: 'del', i: '🗑', t: 'Eliminar conexión', cls: 'del', fn: function () { eliminarConexion(con); } });
    }
    abrirCtx(e, it, 'Enlace ' + con.tipo);
}
function ctxGlobal(e, cg) {
    var it = [{ k: 'info', i: 'ℹ️', t: 'Ver información', fn: function () { conexionSeleccionada = cg.id; dibujarConexiones(); mostrarPanelGlobal(cg); } }];
    if (puedeEditar()) {
        it.push({
            k: 'pt', i: '➕', t: 'Añadir punto de curva aquí', fn: function () {
                var svg = document.getElementById('capa-conexiones'); var r = svg.getBoundingClientRect();
                var arr = (CAPA_GEO.curvas[cg.id] || []).slice(); arr.push([e.clientX - r.left, e.clientY - r.top]);
                CAPA_GEO.curvas[cg.id] = arr; conexionSeleccionada = cg.id; guardarCurvaGlobal(cg.id); dibujarConexiones();
            }
        });
        it.push({ k: 'st', i: '〰️', t: 'Enderezar', dis: !(CAPA_GEO.curvas[cg.id] && CAPA_GEO.curvas[cg.id].length), fn: function () { delete CAPA_GEO.curvas[cg.id]; guardarCurvaGlobal(cg.id); dibujarConexiones(); } });
        it.push('-');
        it.push({ k: 'del', i: '🗑', t: 'Eliminar enlace', cls: 'del', fn: function () { fetch('/api/topologia/conexiones-globales/' + encodeURIComponent(cg.id), { method: 'DELETE', credentials: 'same-origin' }).then(function () { conexionSeleccionada = null; dibujarConexiones(); panelVacio(); }); } });
    }
    abrirCtx(e, it, '🔗 Inter-municipio');
}