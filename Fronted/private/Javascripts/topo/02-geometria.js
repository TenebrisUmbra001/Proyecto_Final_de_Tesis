function representanteVisible(id) {
    var lista = listaActual();
    var i;
    for (i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
    for (i = 0; i < lista.length; i++) if (esContenedor(lista[i].tipo) && contieneId(lista[i], id)) return lista[i];
    return null;
}
function puntoCentro(rep) {
    if (!rep) return null;
    var el = document.querySelector('.elemento[data-id="' + rep.id + '"]');
    if (!el) return null;
    return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
}
function puntoBorde(rep, cx, cy, tx, ty) {
    var el = document.querySelector('.elemento[data-id="' + rep.id + '"]');
    if (!el) return { x: cx, y: cy };
    var dx = tx - cx, dy = ty - cy;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return { x: cx, y: cy };
    if (rep.tipo === 'switch' || rep.tipo === 'modem' || rep.tipo === 'transceiver') {
        var r = (el.offsetWidth / 2) + 2;
        return { x: cx + (dx / len) * r, y: cy + (dy / len) * r };
    }
    var w = (el.offsetWidth / 2) + 2, h = (el.offsetHeight / 2) + 2;
    var sx = (dx !== 0) ? w / Math.abs(dx) : Infinity;
    var sy = (dy !== 0) ? h / Math.abs(dy) : Infinity;
    var t = Math.min(sx, sy, 1);
    return { x: cx + dx * t, y: cy + dy * t };
}

/* ---------- curvas en px ---------- */
function splinePx(pts, seg) {
    if (pts.length < 3) return pts;
    var P = [pts[0]].concat(pts, [pts[pts.length - 1]]), out = [];
    for (var i = 0; i < P.length - 3; i++) {
        var p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3];
        for (var t = 0; t < seg; t++) {
            var s = t / seg, s2 = s * s, s3 = s2 * s;
            out.push({
                x: .5 * (2 * p1.x + (-p0.x + p2.x) * s + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * s2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * s3),
                y: .5 * (2 * p1.y + (-p0.y + p2.y) * s + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * s2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * s3)
            });
        }
    }
    out.push(pts[pts.length - 1]);
    return out;
}
function pathD(pts) {
    var d = '';
    for (var i = 0; i < pts.length; i++) d += (i === 0 ? 'M' : 'L') + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1);
    return d;
}
// 🧭 Centroides geográficos para orientar las troncales hacia su dirección real
var GEO_CENT = {};
function normGeo(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
function canonGeo(s) {
    var n = normGeo(s), m = {
        pinar: 'pinardelrio', pinardelrio: 'pinardelrio',
        consolacion: 'consolaciondelsur', consolaciondelsur: 'consolaciondelsur',
        sanjuan: 'sanjuanymartinez', sanjuanymartinez: 'sanjuanymartinez',
        minas: 'minasdematahambre', minasdematahambre: 'minasdematahambre', minasmatahambre: 'minasdematahambre',
        palma: 'lapalma', lapalma: 'lapalma',
        palacios: 'lospalacios', lospalacios: 'lospalacios',
        sandino: 'sandino', mantua: 'mantua', guane: 'guane', vinales: 'vinales', sanluis: 'sanluis'
    };
    return m[n] || n;
}
function centroideDe(nombre) { return GEO_CENT[canonGeo(nombre)] || null; }
function cargarGeoCentroides() {
    fetch('/private/geo/municipios.geojson', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (gj) {
            if (!gj || !gj.features || typeof L === 'undefined') return;
            gj.features.forEach(function (f) {
                if (!f || !f.geometry) return;
                var nm = (f.properties && (f.properties.name || f.properties.nombre)) || '';
                try {
                    var c = L.geoJSON(f).getBounds().getCenter();
                    GEO_CENT[canonGeo(nm)] = { lat: c.lat, lng: c.lng };
                } catch (e) { }
            });
            dibujarConexiones();
        })
        .catch(function () { });
}
// Dirección en pantalla (y crece hacia abajo) desde un municipio hacia otro
function direccionHacia(localNombre, remotoNombre) {
    var a = centroideDe(localNombre), b = centroideDe(remotoNombre);
    if (!a || !b) return { x: 1, y: 0 };
    var dx = b.lng - a.lng, dy = -(b.lat - a.lat);
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-9) return { x: 1, y: 0 };
    return { x: dx / len, y: dy / len };
}
// 🧭 Dirección hacia el contenedor hermano que esconde el otro extremo,
// usando el plano px del padre. Funciona en cualquier nivel de la ruta.
function direccionExternaHacia(otroId) {
    if (!ruta.length) return { x: 1, y: 0 };
    var actual = ruta[ruta.length - 1];
    var padre = ruta.length >= 2 ? ruta[ruta.length - 2] : null;
    var hermanos = padre ? hijosDe(padre) : datos.unidades;
    var herm = null;
    for (var i = 0; i < hermanos.length; i++) {
        if (hermanos[i].id === actual.id) continue;
        if (hermanos[i].id === otroId || contieneId(hermanos[i], otroId)) { herm = hermanos[i]; break; }
    }
    if (!herm) return { x: 1, y: 0 };
    var ax = actual.x + actual.width / 2, ay = actual.y + actual.height / 2;
    var bx = herm.x + herm.width / 2, by = herm.y + herm.height / 2;
    var dx = bx - ax, dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1e-6) return { x: 1, y: 0 };
    return { x: dx / len, y: dy / len };
}
function trazoPx(con, pA, pB, idx, n, esGlobal) {
    var man = getPuntosCon(con, esGlobal), pts = [pA];
    if (man && man.length) man.forEach(function (p) { pts.push({ x: p[0], y: p[1] }); });
    else if (n > 1) {
        var dx = pB.x - pA.x, dy = pB.y - pA.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var off = (idx - (n - 1) / 2) * 16;
        pts.push({ x: (pA.x + pB.x) / 2 - dy / len * off, y: (pA.y + pB.y) / 2 + dx / len * off });
    }
    pts.push(pB);
    return splinePx(pts, 14);
}