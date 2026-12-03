// 🔧 Sin localStorage: todo por query string
var SVGNS = 'http://www.w3.org/2000/svg';

function getQueryParams() {
    var params = {};
    var search = window.location.search;
    if (!search || search.length < 2) return params;
    var s = search.substring(1);
    var pairs = s.split('&');
    for (var i = 0; i < pairs.length; i++) {
        var idx = pairs[i].indexOf('=');
        if (idx > 0) {
            var key = decodeURIComponent(pairs[i].substring(0, idx));
            var val = decodeURIComponent(pairs[i].substring(idx + 1).replace(/\+/g, ' '));
            params[key] = val;
        }
    }
    return params;
}

var queryParams = getQueryParams();
var municipioId = queryParams.municipio || '';
var nombreMunicipioActual = queryParams.nombre || '';
var enfocarIdInicial = queryParams.enfocar || '';

var datos = null;
var ruta = [];
var seleccion = null;
var arrastre = null;
var redimension = null;
var esperandoConfirmarEliminar = false;

var modoConexion = false;
var conexionOrigen = null;
var conexionSeleccionada = null;

var nombreUsuario = '';

var ICONOS = {
    unidad: '🏢', edificio: '🏬', local: '🚪',
    'switch': '🔀', modem: '📶', transceiver: '🔌',
    bd: '🗄️', dns: '🌐', firewall: '🛡️', servidor: '💻',
    pc: '🖥️'
};

var VELOCIDADES = ['100 Mbps', '1 Gbps', '10 Gbps', '40 Gbps', '100 Gbps'];

var VEL_MBPS = {
    '100 Mbps': 100, '1 Gbps': 1000, '10 Gbps': 10000, '40 Gbps': 40000, '100 Gbps': 100000
};

var tiempoAnim = 0;
var rolUsuario = null;

// Curvas: arrastre de puntos de control
var arrastreCurva = null;

// 🌐 Curvas de conexiones GLOBALES: persisten en la capa geo del servidor
var CAPA_GEO = { locks: {}, pos: {}, curvas: {} };

var estadosRemotos = {};
var desgloseActual = [];

function puedeEditar() {
    return rolUsuario === 'superadmin' || rolUsuario === 'admin';
}

function esContenedor(tipo) { return tipo === 'unidad' || tipo === 'edificio' || tipo === 'local'; }
function esEquipo(tipo) { return tipo === 'switch' || tipo === 'modem' || tipo === 'transceiver'; }
function esServicio(tipo) { return tipo === 'bd' || tipo === 'dns' || tipo === 'firewall' || tipo === 'servidor'; }
function esPC(tipo) { return tipo === 'pc'; }

function esc(txt) {
    return String(txt == null ? '' : txt)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

function hijosDe(obj) {
    if (obj.tipo === 'unidad') return obj.edificios || [];
    if (obj.tipo === 'edificio') return obj.locales || [];
    if (obj.tipo === 'local') return (obj.sublocales || []).concat(obj.equipos || []).concat(obj.servicios || []).concat(obj.pcs || []);
    return [];
}

function tamanosPorTipo(tipo) {
    if (tipo === 'unidad') return { w: 320, h: 240 };
    if (tipo === 'edificio') return { w: 220, h: 170 };
    if (tipo === 'local') return { w: 160, h: 120 };
    if (tipo === 'pc') return { w: 80, h: 60 };
    return { w: 80, h: 80 };
}

function buscarConPadres(id) {
    var resultado = null;
    function rec(obj, padres) {
        if (resultado) return;
        if (obj.id === id) { resultado = { obj: obj, padres: padres }; return; }
        var hijos = hijosDe(obj);
        for (var i = 0; i < hijos.length; i++) rec(hijos[i], esContenedor(hijos[i].tipo) ? padres.concat([hijos[i]]) : padres);
    }
    for (var u = 0; u < datos.unidades.length && !resultado; u++) rec(datos.unidades[u], [datos.unidades[u]]);
    return resultado;
}

function buscarObjPorId(id) {
    function rec(obj) {
        if (obj.id === id) return obj;
        var hijos = hijosDe(obj);
        for (var i = 0; i < hijos.length; i++) { var r = rec(hijos[i]); if (r) return r; }
        return null;
    }
    for (var u = 0; u < datos.unidades.length; u++) { var r = rec(datos.unidades[u]); if (r) return r; }
    return null;
}

function contieneId(obj, id) {
    var hijos = hijosDe(obj);
    for (var i = 0; i < hijos.length; i++) {
        if (hijos[i].id === id) return true;
        if (esContenedor(hijos[i].tipo) && contieneId(hijos[i], id)) return true;
    }
    return false;
}

function nombreDe(o) { return o ? (o.descripcion || o.nombre || o.id) : '?'; }

function estadoDe(id) { var e = estadosRemotos[id]; return e ? e.estado : null; }
function colorEstado(id) {
    var e = estadoDe(id);
    return e === 'online' ? '#21c063' : e === 'offline' ? '#e74c3c' : e === 'degradado' ? '#f39c12' : '#95a5a6';
}

function listaActual() {
    if (ruta.length === 0) return datos.unidades;
    if (ruta.length === 1) { ruta[0].edificios = ruta[0].edificios || []; return ruta[0].edificios; }
    if (ruta.length === 2) { ruta[1].locales = ruta[1].locales || []; return ruta[1].locales; }
    var actual = ruta[ruta.length - 1];
    return (actual.sublocales || []).concat(actual.equipos || []).concat(actual.servicios || []).concat(actual.pcs || []);
}

function contarEquiposRed() {
    var c = { 'switch': 0, 'modem': 0, 'transceiver': 0 };
    function contarEnObj(obj) {
        var hijos = hijosDe(obj);
        for (var i = 0; i < hijos.length; i++) {
            var hijo = hijos[i];
            if (esEquipo(hijo.tipo) && c.hasOwnProperty(hijo.tipo)) c[hijo.tipo]++;
            if (esContenedor(hijo.tipo)) contarEnObj(hijo);
        }
    }
    for (var u = 0; u < datos.unidades.length; u++) contarEnObj(datos.unidades[u]);
    return c;
}

function actualizarContador() {
    var c = contarEquiposRed();
    var total = c['switch'] + c['modem'] + c['transceiver'];
    document.getElementById('contadorEquipos').textContent =
        'Equipos de red: ' + total + ' (' + c['switch'] + ' switch, ' + c['modem'] + ' modem, ' + c['transceiver'] + ' transceiver)';
}

function rutaBaseDe() {
    var partes = [datos.nombre];
    for (var i = 0; i < ruta.length; i++) partes.push(ruta[i].descripcion || ruta[i].nombre);
    return partes.join(' > ');
}