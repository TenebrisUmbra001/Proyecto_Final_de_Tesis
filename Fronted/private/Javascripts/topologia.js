// 🔧 Cargador de módulos: el HTML solo referencia este archivo.
(function () {
    var BASE = '/private/Javascripts/';
    var MODS = [
        'topo/00-nucleo.js',
        'topo/01-datos.js',
        'topo/02-geometria.js',
        'topo/03-conexiones.js',
        'topo/04-lienzo.js',
        'topo/05-modales.js',
        'topo/06-contextual.js',
        'topo/07-lateral.js',
        'topo/08-ssh.js',
        'topo/09-exportar.js',
        'topo/10-main.js'
    ];
    var i = 0;
    function siguiente() {
        if (i >= MODS.length) return;
        var ruta = BASE + MODS[i++];
        var s = document.createElement('script');
        s.src = ruta;
        s.onload = siguiente;
        s.onerror = function () { console.error('[topo] No se pudo cargar: ' + ruta); siguiente(); };
        document.head.appendChild(s);
    }
    siguiente();
})();