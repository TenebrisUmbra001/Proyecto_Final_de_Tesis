function renderListado() {
    var rail = document.getElementById('railLista');
    var titulo = document.getElementById('railTitulo');
    var resumen = document.getElementById('railResumen');
    if (!rail || !datos) return;
    var nivelNombre = ruta.length ? (ruta[ruta.length - 1].descripcion || ruta[ruta.length - 1].nombre) : datos.nombre;
    titulo.textContent = nivelNombre;
    var lista = listaActual();
    var q = (document.getElementById('railBuscar') || {}).value || '';
    q = q.trim().toLowerCase();
    var filtrada = lista.filter(function (o) {
        if (!q) return true;
        return ((o.descripcion || o.nombre || '') + ' ' + (o.ip || '') + ' ' + (o.pr || '')).toLowerCase().indexOf(q) >= 0;
    });
    var c = { switch: 0, modem: 0, transceiver: 0, pc: 0, servicio: 0, cont: 0 };
    lista.forEach(function (o) {
        if (esContenedor(o.tipo)) c.cont++;
        else if (esEquipo(o.tipo)) c[o.tipo]++;
        else if (esPC(o.tipo)) c.pc++;
        else c.servicio++;
    });
    resumen.innerHTML = '<span>' + lista.length + ' elementos</span><span>' + c.cont + ' cont.</span><span>' + (c.switch + c.modem + c.transceiver) + ' red</span><span>' + c.pc + ' PC</span>';
    var h = '';
    if (!filtrada.length) h = '<p class="rail-vacio">Sin elementos en este nivel.</p>';
    filtrada.forEach(function (o) {
        var st = esContenedor(o.tipo) ? null : estadoDe(o.id);
        var dot = esContenedor(o.tipo) ? '#22d3ee' : colorEstado(o.id);
        var meta = esContenedor(o.tipo) ? (hijosDe(o).length + ' hijos') : (o.ip || '');
        h += '<div class="rail-item' + (seleccion && seleccion.id === o.id ? ' activo' : '') + '" data-id="' + esc(o.id) + '">' +
            '<i class="rail-dot" style="background:' + dot + '"></i>' +
            '<span class="rail-txt"><b>' + (ICONOS[o.tipo] || '') + ' ' + esc(o.descripcion || o.nombre) + '</b><span>' + esc(meta) + '</span></span>' +
            (esContenedor(o.tipo) ? '<button class="rail-entrar" data-entrar="' + esc(o.id) + '" title="Entrar">↘</button>' : '') +
            '</div>';
    });
    rail.innerHTML = h;
    rail.querySelectorAll('.rail-item').forEach(function (el) {
        el.addEventListener('click', function (e) {
            if (e.target.classList.contains('rail-entrar')) return;
            var o = buscarObjPorId(this.getAttribute('data-id'));
            if (o) { seleccionar(o); var dom = document.querySelector('.elemento[data-id="' + o.id + '"]'); if (dom) dom.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); }
        });
    });
    rail.querySelectorAll('.rail-entrar').forEach(function (b) {
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            var o = buscarObjPorId(this.getAttribute('data-entrar'));
            if (o && esContenedor(o.tipo)) { ruta.push(o); seleccion = null; renderizar(); panelVacio(); }
        });
    });
}