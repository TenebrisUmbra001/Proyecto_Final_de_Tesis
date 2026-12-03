document.addEventListener('mousemove', function (e) {
    if (arrastreCurva) {
        var svg = document.getElementById('capa-conexiones');
        if (!svg) return;
        var rect = svg.getBoundingClientRect();
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        var con = arrastreCurva.con;
        var arr = getPuntosCon(con, arrastreCurva.global).slice();
        arr[arrastreCurva.idx] = [x, y];
        setPuntosCon(con, arrastreCurva.global, arr);
        dibujarConexiones();
        return;
    }
    if (arrastre) {
        var dx = e.clientX - arrastre.startX;
        var dy = e.clientY - arrastre.startY;
        if (!arrastre.moved && (Math.abs(dx) + Math.abs(dy)) > 4) arrastre.moved = true;
        if (arrastre.moved) {
            arrastre.obj.x = arrastre.x + dx;
            arrastre.obj.y = arrastre.y + dy;
            arrastre.el.style.left = arrastre.obj.x + 'px';
            arrastre.el.style.top = arrastre.obj.y + 'px';
            dibujarConexiones();
        }
    } else if (redimension) {
        var nw = Math.max(50, redimension.w + (e.clientX - redimension.startX));
        var nh = Math.max(40, redimension.h + (e.clientY - redimension.startY));
        redimension.obj.width = nw; redimension.obj.height = nh;
        redimension.el.style.width = nw + 'px';
        redimension.el.style.height = nh + 'px';
        dibujarConexiones();
    }
});

document.addEventListener('mouseup', function () {
    if (arrastreCurva) {
        var g = arrastreCurva.global, id = arrastreCurva.con.id;
        arrastreCurva = null;
        if (g) guardarCurvaGlobal(id); else guardar();
        dibujarConexiones();
        return;
    }
    if (redimension) { redimension = null; guardar(); return; }
    if (arrastre) {
        var a = arrastre;
        arrastre = null;
        if (a.moved) guardar();
        else if (puedeEditar() && (esEquipo(a.obj.tipo) || esServicio(a.obj.tipo) || esPC(a.obj.tipo))) mostrarModalEdicion(a.obj);
    }
});

function iniciar() {
    cargar();
    cargarCapaGeo();
    cargarGeoCentroides();
    fetch('/api/sesion', { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (s) { rolUsuario = s.rol || 'operador'; nombreUsuario = s.nombre || ''; aplicarPermisos(); })
        .catch(function () { rolUsuario = 'operador'; aplicarPermisos(); });

    document.getElementById('btnVolver').addEventListener('click', function () { window.location.href = '/private/geomapa.html'; });
    document.getElementById('btnConectar').addEventListener('click', toggleModoConexion);
    document.getElementById('btnSalir').addEventListener('click', function () { fetch('/api/logout', { method: 'POST' }).then(function () { window.location.href = '/'; }); });

    document.getElementById('lienzo').addEventListener('mousedown', function () {
        if (modoConexion) return;
        seleccion = null; conexionSeleccionada = null; esperandoConfirmarEliminar = false;
        marcarSeleccion(); panelVacio(); dibujarConexiones(); renderListado();
    });
    document.getElementById('lienzo').addEventListener('contextmenu', function (e) {
        if (e.target.closest('.elemento') || e.target.closest('.linea-hit') || e.target.closest('.handle-curva')) return;
        e.preventDefault();
        ctxLienzo(e);
    });

    var railBuscar = document.getElementById('railBuscar');
    if (railBuscar) railBuscar.addEventListener('input', renderListado);
    var railToggle = document.getElementById('railToggle');
    var railAbrir = document.getElementById('railAbrir');
    var rail = document.getElementById('rail');
    if (railToggle) railToggle.addEventListener('click', function () { rail.classList.add('cerrado'); railAbrir.style.display = 'flex'; });
    if (railAbrir) railAbrir.addEventListener('click', function () { rail.classList.remove('cerrado'); railAbrir.style.display = 'none'; });
    var leyendaToggle = document.getElementById('leyendaToggle');
    if (leyendaToggle) leyendaToggle.addEventListener('click', function () { document.getElementById('leyenda').classList.toggle('closed'); });

    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#ctxMenu')) cerrarCtx(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cerrarCtx(); if (modoConexion) toggleModoConexion(); } });
}

// 🔧 Arranque: los módulos pueden llegar después de DOMContentLoaded.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
} else {
    iniciar();
}