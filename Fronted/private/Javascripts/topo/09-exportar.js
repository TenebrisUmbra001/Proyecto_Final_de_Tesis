function normalizarEquipo(eq, ubicacion) {
    return {
        id: eq.id, tipo: eq.tipo || 'pc', descripcion: eq.descripcion || eq.nombre || '',
        pr: eq.pr || '', sello: eq.sello || '', marca: eq.marca || '', modelo: eq.modelo || '',
        fecha_instalacion: eq.fecha_instalacion || '', ubicacion: ubicacion, municipio: datos.nombre,
        ip: eq.ip || '', tipo_gestion: eq.tipo_gestion || '', gestionable: !!eq.gestionable,
        velocidad_enlace: eq.velocidad_enlace || '',
        puertos_fibra: eq.puertos_fibra || 0, puertos_fibra_en_uso: eq.puertos_fibra_en_uso || 0,
        puertos_ethernet: eq.puertos_ethernet || 0, puertos_ethernet_en_uso: eq.puertos_ethernet_en_uso || 0,
        puerto_ethernet: eq.puerto_ethernet || 0, puerto_ethernet_en_uso: eq.puerto_ethernet_en_uso || 0,
        usa_adsl: !!eq.usa_adsl, prioridad: eq.prioridad || 'baja',
        sistemas_atiende: eq.sistemas_atiende || '', monitoreo: eq.monitoreo || 'ping'
    };
}
function recogerEquiposDe(obj, rutaPadres) {
    var out = [];
    var nombreObj = obj.descripcion || obj.nombre || '';
    var rutaActual = rutaPadres ? rutaPadres + ' > ' + nombreObj : nombreObj;
    (obj.equipos || []).forEach(function (eq) { out.push(normalizarEquipo(eq, rutaActual)); });
    (obj.servicios || []).forEach(function (sv) { out.push(normalizarEquipo(sv, rutaActual)); });
    (obj.pcs || []).forEach(function (pc) { out.push(normalizarEquipo(pc, rutaActual)); });
    (obj.edificios || []).forEach(function (h) { out = out.concat(recogerEquiposDe(h, rutaActual)); });
    (obj.locales || []).forEach(function (h) { out = out.concat(recogerEquiposDe(h, rutaActual)); });
    (obj.sublocales || []).forEach(function (h) { out = out.concat(recogerEquiposDe(h, rutaActual)); });
    return out;
}

function descargarArchivoTopo(contenido, nombre, mime) {
    var blob = new Blob([contenido], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
}

function exportarDesglose(fmt) {
    var lista = desgloseActual;
    if (!lista.length) { alert('No hay equipos para exportar en este contenedor.'); return; }
    var fecha = new Date().toISOString().slice(0, 10);
    var base = 'inventario_' + (datos.nombre || 'municipio').replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + fecha;
    if (fmt === 'xlsx') {
        var filas = lista.map(function (e) {
            return { 'ID': e.id, 'Tipo': e.tipo, 'Descripción': e.descripcion, 'PR / Código': e.pr, 'Sello': e.sello, 'Marca': e.marca, 'Modelo': e.modelo, 'Fecha instalación': e.fecha_instalacion ? String(e.fecha_instalacion).slice(0, 10) : '', 'Ubicación': e.ubicacion, 'Municipio': e.municipio, 'IP': e.ip };
        });
        var ws = XLSX.utils.json_to_sheet(filas);
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Inventario');
        XLSX.writeFile(wb, base + '.xlsx');
        return;
    }
    if (fmt === 'oracle') {
        var lineas = ['\uFEFF"ID";"TIPO";"DESCRIPCION";"PR";"SELLO";"MARCA";"MODELO";"FECHA_INSTALACION";"UBICACION";"MUNICIPIO"'];
        lista.forEach(function (e) {
            var f = e.fecha_instalacion ? String(e.fecha_instalacion).slice(0, 10) : '';
            var row = [e.id, e.tipo, e.descripcion, e.pr, e.sello, e.marca, e.modelo, f, e.ubicacion, e.municipio].map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; });
            lineas.push(row.join(';'));
        });
        descargarArchivoTopo(lineas.join('\n'), base + '.dat', 'text/csv;charset=utf-8');
        var ctl = '-- Archivo de control SQL*Loader\nOPTIONS (SKIP=1, ROWS=1000)\nLOAD DATA\nCHARACTERSET UTF8\nINFILE \'' + base + '.dat\'\nINTO TABLE INVENTARIO_FISICO_RIM\nFIELDS TERMINATED BY ";" OPTIONALLY ENCLOSED BY \'"\'\nTRAILING NULLCOLS\n(\n  ID, TIPO, DESCRIPCION, PR, SELLO, MARCA, MODELO, FECHA_INSTALACION DATE "YYYY-MM-DD", UBICACION, MUNICIPIO\n)\n';
        setTimeout(function () { descargarArchivoTopo(ctl, 'inventario_fragmento.ctl', 'text/plain;charset=utf-8'); }, 300);
        return;
    }
    if (fmt === 'sql') {
        var sql = '-- Inventario de contenedor — generado ' + new Date().toISOString() + '\n';
        lista.forEach(function (e) {
            var f = e.fecha_instalacion ? "TO_DATE('" + String(e.fecha_instalacion).slice(0, 10) + "', 'YYYY-MM-DD')" : 'NULL';
            function q(v) { return "'" + String(v == null ? '' : v).replace(/'/g, "''") + "'"; }
            sql += 'INSERT INTO INVENTARIO_FISICO_RIM (ID, TIPO, DESCRIPCION, PR, SELLO, MARCA, MODELO, FECHA_INSTALACION, UBICACION, MUNICIPIO, FECHA_CARGA) VALUES (' + q(e.id) + ', ' + q(e.tipo) + ', ' + q(e.descripcion) + ', ' + q(e.pr) + ', ' + q(e.sello) + ', ' + q(e.marca) + ', ' + q(e.modelo) + ', ' + f + ', ' + q(e.ubicacion) + ', ' + q(e.municipio) + ', SYSDATE);\n';
        });
        sql += '\nCOMMIT;\n';
        descargarArchivoTopo(sql, base + '.sql', 'text/plain;charset=utf-8');
    }
}

function abrirModalExportar() {
    var html = '<p style="margin-bottom:15px;color:#555;">Elige el formato para exportar <strong>' + desgloseActual.length + ' equipo(s)</strong> de este contenedor:</p>';
    html += '<div>';
    html += '<button class="btn-add" id="optXlsx" style="padding:12px;width:100%;text-align:left;margin-bottom:8px;">📥 <strong>Excel (.xlsx)</strong><br><span style="font-size:11px;color:#666;">Para análisis en Excel, LibreOffice, Google Sheets</span></button>';
    html += '<button class="btn-add" id="optOracle" style="padding:12px;width:100%;text-align:left;margin-bottom:8px;">🗄️ <strong>Oracle SQL*Loader (.dat + .ctl)</strong><br><span style="font-size:11px;color:#666;">Para importar a Oracle con SQL*Loader</span></button>';
    html += '<button class="btn-add" id="optSql" style="padding:12px;width:100%;text-align:left;margin-bottom:8px;">📜 <strong>SQL (.sql)</strong><br><span style="font-size:11px;color:#666;">Script INSERT para PostgreSQL, Oracle, MySQL</span></button>';
    html += '</div>';
    html += '<button class="btn-del" id="btnCerrarExp" style="margin-top:15px;background:#555;width:100%;">Cancelar</button>';
    abrirModal('📥 Exportar datos del contenedor', html);
    document.getElementById('optXlsx').addEventListener('click', function () { cerrarModal(); exportarDesglose('xlsx'); });
    document.getElementById('optOracle').addEventListener('click', function () { cerrarModal(); exportarDesglose('oracle'); });
    document.getElementById('optSql').addEventListener('click', function () { cerrarModal(); exportarDesglose('sql'); });
    document.getElementById('btnCerrarExp').addEventListener('click', cerrarModal);
}