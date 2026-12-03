function iniciarAnimacionConexiones() {
    return setInterval(function () {
        tiempoAnim += 0.012;
        if (tiempoAnim > 1) tiempoAnim = 0;
        var svg = document.getElementById('capa-conexiones');
        if (!svg) return;
        var paths = svg.querySelectorAll('path.linea-conexion');
        for (var i = 0; i < paths.length; i++) {
            var p = paths[i];
            var id = p.getAttribute('data-con');
            var len = 0;
            try { len = p.getTotalLength(); } catch (e) { continue; }
            if (!len) continue;
            var puntos = svg.querySelectorAll('circle.paquete[data-con="' + id + '"]');
            for (var q = 0; q < puntos.length; q++) {
                var t = tiempoAnim + parseFloat(puntos[q].getAttribute('data-offset'));
                if (t > 1) t -= 1;
                try {
                    var pt = p.getPointAtLength(len * t);
                    puntos[q].setAttribute('cx', pt.x);
                    puntos[q].setAttribute('cy', pt.y);
                } catch (e) { }
            }
        }
    }, 50);
}

function dibujarConexiones() {
    var svg = document.getElementById('capa-conexiones');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var preparadas = [];
    for (var i = 0; i < datos.conexiones.length; i++) {
        var con = datos.conexiones[i];
        var repA = representanteVisible(con.desde);
        var repB = representanteVisible(con.hasta);
        if (repA && repB && repA.id === repB.id) continue;
        var pA = repA ? puntoCentro(repA) : null;
        var pB = repB ? puntoCentro(repB) : null;
        if (!pA && !pB) continue;
        var extA = false, extB = false;
        if (!pA && pB) { var dA = direccionExternaHacia(con.desde); pA = { x: pB.x + dA.x * 4000, y: pB.y + dA.y * 4000 }; extA = true; }
        if (!pB && pA) { var dB = direccionExternaHacia(con.hasta); pB = { x: pA.x + dB.x * 4000, y: pA.y + dB.y * 4000 }; extB = true; }
        if (!pA || !pB) continue;
        var cA = { x: pA.x, y: pA.y }, cB = { x: pB.x, y: pB.y };
        if (repA) pA = puntoBorde(repA, cA.x, cA.y, cB.x, cB.y);
        if (repB) pB = puntoBorde(repB, cB.x, cB.y, cA.x, cA.y);
        var kA = repA ? repA.id : 'EXT', kB = repB ? repB.id : 'EXT';
        var clave = kA < kB ? kA + '|' + kB : kB + '|' + kA;
        preparadas.push({ con: con, repA: repA, repB: repB, pA: pA, pB: pB, extA: extA, extB: extB, clave: clave, idx: 0 });
    }
    var conteo = {};
    for (var p = 0; p < preparadas.length; p++) {
        var cl = preparadas[p].clave;
        if (conteo[cl] == null) conteo[cl] = 0;
        preparadas[p].idx = conteo[cl]++;
    }

    for (var q = 0; q < preparadas.length; q++) {
        (function (item) {
            try {
                var con = item.con;
                var total = conteo[item.clave];
                var pts = trazoPx(con, item.pA, item.pB, item.idx, total, false);
                var d = pathD(pts);

                var objA = buscarObjPorId(con.desde);
                var objB = buscarObjPorId(con.hasta);
                var stA = estadoDe(con.desde), stB = estadoDe(con.hasta);
                var caido = (stA === 'offline' || stB === 'offline');
                var degradado = (!caido) && (stA === 'degradado' || stB === 'degradado');
                var color = con.tipo === 'FO' ? '#ff9f1c' : '#70e000';
                if (degradado) color = '#f39c12';
                if (caido) color = '#e74c3c';
                var grosor = (con.id === conexionSeleccionada) ? 7 : 5;

                var line = document.createElementNS(SVGNS, 'path');
                line.setAttribute('d', d);
                line.setAttribute('class', 'linea-conexion');
                line.setAttribute('data-con', con.id);
                line.setAttribute('stroke', color);
                line.setAttribute('stroke-width', grosor);
                line.setAttribute('fill', 'none');
                line.setAttribute('stroke-linecap', 'round');
                line.setAttribute('pointer-events', 'none');
                if (item.extA || item.extB) line.setAttribute('opacity', '0.6');
                if (caido) line.setAttribute('stroke-dasharray', '6 8');
                else if (degradado) line.setAttribute('stroke-dasharray', '12 6');
                svg.appendChild(line);

                if (!caido) {
                    for (var pp = 0; pp < 3; pp++) {
                        var c = document.createElementNS(SVGNS, 'circle');
                        c.setAttribute('r', '3.5');
                        c.setAttribute('class', 'paquete');
                        c.setAttribute('data-con', con.id);
                        c.setAttribute('data-offset', (pp / 3).toFixed(2));
                        c.setAttribute('fill', '#ffffff');
                        c.setAttribute('pointer-events', 'none');
                        c.setAttribute('cx', pts[0].x); c.setAttribute('cy', pts[0].y);
                        if (item.extA || item.extB) c.setAttribute('opacity', '0.6');
                        svg.appendChild(c);
                    }
                }
                if (caido) {
                    var mx = (item.pA.x + item.pB.x) / 2, my = (item.pA.y + item.pB.y) / 2;
                    var xmark = document.createElementNS(SVGNS, 'text');
                    xmark.setAttribute('x', mx); xmark.setAttribute('y', my + 6);
                    xmark.setAttribute('text-anchor', 'middle');
                    xmark.setAttribute('fill', '#e74c3c');
                    xmark.setAttribute('font-size', '20'); xmark.setAttribute('font-weight', 'bold');
                    xmark.setAttribute('pointer-events', 'none');
                    xmark.textContent = '✕';
                    svg.appendChild(xmark);
                }
                if (con.puertoDesde != null && item.repA) {
                    var lblA = document.createElementNS(SVGNS, 'text');
                    lblA.setAttribute('x', item.pA.x); lblA.setAttribute('y', item.pA.y - 8);
                    lblA.setAttribute('text-anchor', 'middle'); lblA.setAttribute('fill', '#fff');
                    lblA.setAttribute('font-size', '10'); lblA.setAttribute('font-weight', 'bold');
                    lblA.setAttribute('pointer-events', 'none');
                    lblA.setAttribute('style', 'text-shadow:1px 1px 2px #000;');
                    lblA.textContent = 'p' + con.puertoDesde;
                    svg.appendChild(lblA);
                }
                if (con.puertoHasta != null && item.repB) {
                    var lblB = document.createElementNS(SVGNS, 'text');
                    lblB.setAttribute('x', item.pB.x); lblB.setAttribute('y', item.pB.y - 8);
                    lblB.setAttribute('text-anchor', 'middle'); lblB.setAttribute('fill', '#fff');
                    lblB.setAttribute('font-size', '10'); lblB.setAttribute('font-weight', 'bold');
                    lblB.setAttribute('pointer-events', 'none');
                    lblB.setAttribute('style', 'text-shadow:1px 1px 2px #000;');
                    lblB.textContent = 'p' + con.puertoHasta;
                    svg.appendChild(lblB);
                }

                var hit = document.createElementNS(SVGNS, 'path');
                hit.setAttribute('d', d);
                hit.setAttribute('class', 'linea-hit');
                hit.setAttribute('stroke', 'transparent');
                hit.setAttribute('stroke-width', '16');
                hit.setAttribute('fill', 'none');
                hit.setAttribute('stroke-linecap', 'round');
                hit.setAttribute('pointer-events', 'stroke');
                hit.style.cursor = 'pointer';

                var title = document.createElementNS(SVGNS, 'title');
                var pA_txt = (con.puertoDesde != null) ? ' [puerto ' + con.puertoDesde + ']' : '';
                var pB_txt = (con.puertoHasta != null) ? ' [puerto ' + con.puertoHasta + ']' : '';
                var nombreA = objA ? (objA.descripcion || objA.nombre || '?') : '?';
                var nombreB = objB ? (objB.descripcion || objB.nombre || '?') : '?';
                var nomA = nombreA + pA_txt + (item.extA ? ' (fuera de esta vista)' : '');
                var nomB = nombreB + pB_txt + (item.extB ? ' (fuera de esta vista)' : '');
                var estadoTxt = caido ? ' — ⚠️ CAÍDO' : (degradado ? ' — ⚠️ degradado' : '');
                title.textContent = nomA + ' ↔ ' + nomB + ' — ' + con.tipo + ' ' + con.velocidad + estadoTxt;
                hit.appendChild(title);

                hit.addEventListener('mousedown', function (e) { e.stopPropagation(); });
                hit.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (modoConexion) return;
                    conexionSeleccionada = con.id;
                    dibujarConexiones();
                    mostrarPanelConexion(con);
                });
                hit.addEventListener('contextmenu', function (e) {
                    e.preventDefault(); e.stopPropagation();
                    ctxConexion(e, con);
                });
                svg.appendChild(hit);

                if (con.id === conexionSeleccionada && puedeEditar()) {
                    dibujarHandles(svg, con, item, false);
                }
            } catch (err) {
                console.error('Error dibujando conexión ' + con.id + ':', err);
            }
        })(preparadas[q]);
    }

    dibujarConexionesGlobalesEnTopologia();
}

function dibujarHandles(svg, con, item, esGlobal) {
    var man = getPuntosCon(con, esGlobal);
    man.forEach(function (p, i) {
        var h = document.createElementNS(SVGNS, 'circle');
        h.setAttribute('cx', p[0]); h.setAttribute('cy', p[1]); h.setAttribute('r', 7);
        h.setAttribute('class', 'handle-curva');
        h.setAttribute('data-con', con.id); h.setAttribute('data-idx', i);
        h.setAttribute('fill', '#22d3ee'); h.setAttribute('stroke', '#0b1524'); h.setAttribute('stroke-width', 2);
        h.setAttribute('pointer-events', 'all');
        h.style.cursor = 'grab';
        h.addEventListener('mousedown', function (e) {
            e.stopPropagation(); e.preventDefault();
            arrastreCurva = { con: con, idx: i, ghost: false, global: esGlobal };
        });
        h.addEventListener('contextmenu', function (e) {
            e.preventDefault(); e.stopPropagation();
            var arr = getPuntosCon(con, esGlobal).slice(); arr.splice(i, 1); setPuntosCon(con, esGlobal, arr);
            if (esGlobal) guardarCurvaGlobal(con.id); else guardar();
            dibujarConexiones();
        });
        svg.appendChild(h);
    });
    var anclas = [item.pA].concat(man.map(function (p) { return { x: p[0], y: p[1] }; }), [item.pB]);
    for (var t = 0; t < anclas.length - 1; t++) {
        (function (tramo) {
            var A = anclas[tramo], B = anclas[tramo + 1];
            var mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
            var g = document.createElementNS(SVGNS, 'circle');
            g.setAttribute('cx', mid.x); g.setAttribute('cy', mid.y); g.setAttribute('r', 5.5);
            g.setAttribute('class', 'handle-curva-ghost');
            g.setAttribute('fill', 'rgba(34,211,238,0.35)');
            g.setAttribute('stroke', '#22d3ee'); g.setAttribute('stroke-width', 1.5);
            g.setAttribute('stroke-dasharray', '3 2');
            g.setAttribute('pointer-events', 'all');
            g.style.cursor = 'grab';
            var tt = document.createElementNS(SVGNS, 'title');
            tt.textContent = 'Arrastra para curvar';
            g.appendChild(tt);
            g.addEventListener('mousedown', function (e) {
                e.stopPropagation(); e.preventDefault();
                var arr = getPuntosCon(con, esGlobal).slice(); arr.splice(tramo, 0, [mid.x, mid.y]); setPuntosCon(con, esGlobal, arr);
                arrastreCurva = { con: con, idx: tramo, ghost: true, global: esGlobal };
                dibujarConexiones();
            });
            svg.appendChild(g);
        })(t);
    }
}

// 🌐 Globales: abanico separado + curvas persistidas + hover/click con info
function dibujarConexionesGlobalesEnTopologia() {
    fetch('/api/topologia/conexiones-globales', { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (globales) {
            window.conexionesGlobalesActivas = globales;
            var svg = document.getElementById('capa-conexiones');
            if (!svg) return;
            var localNombre = datos.nombre || nombreMunicipioActual;
            var grupos = {};
            var items = [];
            for (var i = 0; i < globales.length; i++) {
                var cg = globales[i];
                var esDesdeAqui = cg.desde_municipio_id === municipioId;
                var esHastaAqui = cg.hasta_municipio_id === municipioId;
                if (!esDesdeAqui && !esHastaAqui) continue;
                var equipoLocalId = esDesdeAqui ? cg.desde_id : cg.hasta_id;
                var munRemoto = esDesdeAqui ? cg.hasta_municipio_nombre : cg.desde_municipio_nombre;
                var repLocal = representanteVisible(equipoLocalId);
                if (!repLocal) continue;
                var pLocal = puntoCentro(repLocal);
                if (!pLocal) continue;
                var dir = direccionHacia(localNombre, munRemoto);
                var pRemoto = { x: pLocal.x + dir.x * 4000, y: pLocal.y + dir.y * 4000 };
                var pBorde = puntoBorde(repLocal, pLocal.x, pLocal.y, pRemoto.x, pRemoto.y);
                var clave = repLocal.id + '|' + (dir.x.toFixed(2)) + ',' + (dir.y.toFixed(2));
                var it = { cg: cg, pL: pBorde, pR: pRemoto, dir: dir, rep: repLocal, munRemoto: munRemoto, clave: clave, idx: 0 };
                items.push(it);
                (grupos[clave] = grupos[clave] || []).push(it);
            }
            Object.keys(grupos).forEach(function (k) {
                var arr = grupos[k];
                for (var t = 0; t < arr.length; t++) { arr[t].idx = t; arr[t].total = arr.length; }
            });

            for (var j = 0; j < items.length; j++) {
                (function (it) {
                    var cg = it.cg;
                    var conLike = { id: cg.id, tipo: cg.tipo, velocidad: cg.velocidad, desde: cg.desde_id, hasta: cg.hasta_id, puertoDesde: cg.puerto_desde, puertoHasta: cg.puerto_hasta };
                    var item = { pA: it.pL, pB: it.pR, idx: it.idx, repA: it.rep, repB: null, extA: false, extB: true };
                    var pts = trazoPx(conLike, item.pA, item.pB, item.idx, it.total, true);
                    var d = pathD(pts);
                    var sel = (cg.id === conexionSeleccionada);
                    var color = cg.tipo === 'FO' ? '#ff9f1c' : '#70e000';

                    var line = document.createElementNS(SVGNS, 'path');
                    line.setAttribute('d', d);
                    line.setAttribute('class', 'linea-conexion');
                    line.setAttribute('data-con', cg.id);
                    line.setAttribute('stroke', color);
                    line.setAttribute('stroke-width', sel ? 7 : 5);
                    line.setAttribute('fill', 'none');
                    line.setAttribute('stroke-dasharray', '12 8');
                    line.setAttribute('stroke-linecap', 'round');
                    line.setAttribute('opacity', '0.9');
                    line.setAttribute('pointer-events', 'none');
                    svg.appendChild(line);

                    if (!sel) {
                        for (var pp = 0; pp < 2; pp++) {
                            var c = document.createElementNS(SVGNS, 'circle');
                            c.setAttribute('r', '3.5'); c.setAttribute('class', 'paquete'); c.setAttribute('data-con', cg.id);
                            c.setAttribute('data-offset', (pp / 2).toFixed(2)); c.setAttribute('fill', '#ffffff');
                            c.setAttribute('pointer-events', 'none'); c.setAttribute('cx', pts[0].x); c.setAttribute('cy', pts[0].y);
                            svg.appendChild(c);
                        }
                    }

                    var hit = document.createElementNS(SVGNS, 'path');
                    hit.setAttribute('d', d);
                    hit.setAttribute('class', 'linea-hit');
                    hit.setAttribute('stroke', 'transparent');
                    hit.setAttribute('stroke-width', '16');
                    hit.setAttribute('fill', 'none');
                    hit.setAttribute('stroke-linecap', 'round');
                    hit.setAttribute('pointer-events', 'stroke');
                    hit.style.cursor = 'pointer';
                    var title = document.createElementNS(SVGNS, 'title');
                    title.textContent = '🔗 INTER-MUNICIPIO\nRemoto: ' + it.munRemoto + '\n' + cg.tipo + ' · ' + cg.velocidad + '\nClick: info / curvas';
                    hit.appendChild(title);
                    hit.addEventListener('mousedown', function (e) { e.stopPropagation(); });
                    hit.addEventListener('click', function (e) {
                        e.stopPropagation();
                        conexionSeleccionada = cg.id; seleccion = null;
                        dibujarConexiones();
                        mostrarPanelGlobal(cg);
                    });
                    hit.addEventListener('contextmenu', function (e) { e.preventDefault(); e.stopPropagation(); ctxGlobal(e, cg); });
                    svg.appendChild(hit);

                    if (sel && puedeEditar()) dibujarHandles(svg, conLike, item, true);

                    var lbl = document.createElementNS(SVGNS, 'text');
                    lbl.setAttribute('x', it.pL.x + it.dir.x * 46);
                    lbl.setAttribute('y', it.pL.y + it.dir.y * 46 - 6);
                    lbl.setAttribute('text-anchor', 'middle'); lbl.setAttribute('fill', '#ff9f1c');
                    lbl.setAttribute('font-size', '13'); lbl.setAttribute('font-weight', 'bold');
                    lbl.setAttribute('pointer-events', 'none');
                    lbl.setAttribute('style', 'text-shadow:1px 1px 3px #000;');
                    lbl.textContent = '🔗 ' + it.munRemoto;
                    svg.appendChild(lbl);
                })(items[j]);
            }
        })
        .catch(function (e) { console.error('Error cargando conexiones globales:', e); });
}

function eliminarConexion(con) {
    var a = buscarObjPorId(con.desde), b = buscarObjPorId(con.hasta);
    sumarPuertoEnUso(a, con.tipo, -1);
    sumarPuertoEnUso(b, con.tipo, -1);
    for (var i = 0; i < datos.conexiones.length; i++) if (datos.conexiones[i].id === con.id) { datos.conexiones.splice(i, 1); break; }
    conexionSeleccionada = null;
    guardar(); renderizar(); panelVacio();
}