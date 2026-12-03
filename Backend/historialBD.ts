import * as fs from 'fs';
import { pool } from './db/db.ts';

// 🔧 Columnas detectadas en runtime (legacy: recurso_id/t/ok/ms; nuevo: equipo_id/estado/latencia_ms/fecha)
let idCol: string | null = null;
let hasOk = false;
let hasNombre = false;
let hasMunicipio = false;
let hasFecha = false;
let hasT = false;
let hasMs = false;
let hasEstado = false;

async function inspeccionar(): Promise<string[]> {
    const r = await pool.query(
        `SELECT column_name FROM information_schema.columns WHERE table_name = 'historial_estados'`
    );
    const names: string[] = r.rows.map((x: any) => x.column_name);
    if (names.indexOf('equipo_id') >= 0) idCol = 'equipo_id';
    else if (names.indexOf('recurso_id') >= 0) idCol = 'recurso_id';
    else idCol = null;
    hasOk = names.indexOf('ok') >= 0;
    hasNombre = names.indexOf('nombre') >= 0;
    hasMunicipio = names.indexOf('municipio') >= 0;
    hasFecha = names.indexOf('fecha') >= 0;
    hasT = names.indexOf('t') >= 0;
    hasMs = names.indexOf('ms') >= 0;
    hasEstado = names.indexOf('estado') >= 0;
    return names;
}

export async function initHistorial() {
    await pool.query(`CREATE TABLE IF NOT EXISTS historial_estados (
        id SERIAL PRIMARY KEY,
        equipo_id VARCHAR(50) NOT NULL,
        estado VARCHAR(20) NOT NULL,
        detalle TEXT,
        latencia_ms INT,
        fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    let names = await inspeccionar();

    // 🔧 FIX: el monitor escribe SIEMPRE equipo_id. Si la tabla es legacy
    //    (solo recurso_id), añadir equipo_id y rellenarlo desde recurso_id
    //    para conservar el histórico y que el monitor pueda insertar.
    if (names.indexOf('equipo_id') < 0) {
        await pool.query(`ALTER TABLE historial_estados ADD COLUMN equipo_id VARCHAR(50)`);
        if (names.indexOf('recurso_id') >= 0) {
            await pool.query(`UPDATE historial_estados SET equipo_id = recurso_id WHERE equipo_id IS NULL`);
        }
        names = await inspeccionar();
    }
    if (!idCol) {
        await pool.query(`ALTER TABLE historial_estados ADD COLUMN equipo_id VARCHAR(50)`);
        idCol = 'equipo_id';
    }

    // Solo añadir fecha si NO existe ya un tiempo real en `t` (evita estampar
    // todas las filas con now() y destruir rangos/MTTR/MTBF).
    if (!hasT && !hasFecha) {
        await pool.query(`ALTER TABLE historial_estados ADD COLUMN fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
        hasFecha = true;
    }
    if (!hasEstado && !hasOk) {
        await pool.query(`ALTER TABLE historial_estados ADD COLUMN IF NOT EXISTS estado VARCHAR(20)`);
        hasEstado = true;
    }

    console.log('✅ [HIST-BD] historial_estados listo (id: ' + idCol + ', tiempo: ' + (hasT ? 't' : (hasFecha ? 'fecha' : 'ninguno')) + ')');
}

export async function obtenerEventosRango(desde: number, hasta: number): Promise<any[]> {
    try {
        if (!idCol) await inspeccionar();
        if (!idCol) return [];

        const okExpr = hasOk ? 'ok' : `(COALESCE(estado, '') IN ('online', 'ok'))`;
        const tExpr = hasT ? 't' : (hasFecha ? '(EXTRACT(EPOCH FROM fecha)::float8 * 1000)' : '0');
        const whereExpr = hasT
            ? 't BETWEEN $1 AND $2'
            : (hasFecha ? 'fecha BETWEEN to_timestamp($1 / 1000.0) AND to_timestamp($2 / 1000.0)' : 'true');
        const orderExpr = hasT ? 't ASC' : (hasFecha ? 'fecha ASC' : 'id ASC');
        const msExpr = hasMs ? 'ms' : 'latencia_ms';

        const sql = `SELECT ${idCol} AS equipo_id,
                            ${okExpr} AS ok,
                            ${tExpr} AS t,
                            ${hasNombre ? 'nombre' : 'NULL'} AS nombre,
                            ${hasMunicipio ? 'municipio' : 'NULL'} AS municipio,
                            ${hasEstado ? 'estado' : 'NULL'} AS estado,
                            detalle,
                            ${msExpr} AS latencia_ms
                     FROM historial_estados
                     WHERE ${whereExpr}
                     ORDER BY ${orderExpr}
                     LIMIT 50000`;

        const r = await pool.query(sql, [desde, hasta]);
        return r.rows.map((x: any) => ({
            equipo_id: x.equipo_id,
            ok: !!x.ok,
            t: Number(x.t),
            nombre: x.nombre || null,
            municipio: x.municipio || null,
            estado: x.estado,
            detalle: x.detalle,
            latencia_ms: x.latencia_ms
        }));
    } catch (e: any) {
        console.warn('⚠️ [HIST-BD] obtenerEventosRango falló (analítica degradada):', e.message);
        return [];
    }
}

export async function migrarDesdeJSON(ruta: string) {
    try {
        if (!fs.existsSync(ruta)) return;
        const raw = fs.readFileSync(ruta, 'utf8');
        const data = JSON.parse(raw);
        if (!Array.isArray(data) || data.length === 0) return;

        const count = await pool.query('SELECT COUNT(*) AS c FROM historial_estados');
        if (parseInt(count.rows[0].c, 10) > 0) return;

        if (!idCol) await inspeccionar();
        if (!idCol) return;

        let insertados = 0;
        for (const ev of data) {
            const id = ev.equipo_id || ev.recurso_id || ev.equipoId || ev.recursoId || ev.id_equipo;
            if (!id) continue;
            const estado = ev.estado || (ev.ok ? 'online' : 'offline');
            const fecha = ev.fecha ? new Date(ev.fecha) : new Date();
            const ms = ev.latencia_ms || ev.latenciaMs || ev.ms || 0;

            const cols: string[] = [idCol];
            const vals: any[] = [id];
            if (hasOk) { cols.push('ok'); vals.push(!!ev.ok); }
            if (hasEstado) { cols.push('estado'); vals.push(estado); }
            if (hasMs) { cols.push('ms'); vals.push(ms); }
            if (hasT) { cols.push('t'); vals.push(fecha.getTime()); }
            if (hasFecha) { cols.push('fecha'); vals.push(fecha); }
            if (hasNombre) { cols.push('nombre'); vals.push(ev.nombre || null); }
            if (hasMunicipio) { cols.push('municipio'); vals.push(ev.municipio || null); }
            cols.push('detalle'); vals.push(ev.detalle || '');
            if (!hasMs && !hasT) { cols.push('latencia_ms'); vals.push(ms); }

            const ph = vals.map((_, i) => '$' + (i + 1)).join(', ');
            await pool.query(`INSERT INTO historial_estados (${cols.join(', ')}) VALUES (${ph})`, vals);
            insertados++;
        }
        console.log(`✅ [HIST-BD] Migrados ${insertados} eventos desde JSON`);
    } catch (e: any) {
        console.warn('⚠️ [HIST-BD] migrarDesdeJSON falló (no bloquea arranque):', e.message);
    }
}

export async function purgarHistorial(dias: number): Promise<number> {
    try {
        const corte = Date.now() - dias * 24 * 60 * 60 * 1000;
        const r = hasT
            ? await pool.query(`DELETE FROM historial_estados WHERE t < $1`, [corte])
            : await pool.query(`DELETE FROM historial_estados WHERE fecha < to_timestamp($1 / 1000.0)`, [corte]);
        return r.rowCount || 0;
    } catch (e: any) {
        console.warn('⚠️ [HIST-BD] purgarHistorial falló:', e.message);
        return 0;
    }
}