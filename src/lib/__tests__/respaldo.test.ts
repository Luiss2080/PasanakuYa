import { DatabaseSync } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { MIGRACIONES } from '../../db/schema';
import { crearRespaldo, FORMATO, leerRespaldo, MENSAJE_ARCHIVO_INVALIDO, restaurarRespaldo, resumenRespaldo, traducirAviso } from '../respaldo';

const valido = {
  formato: FORMATO,
  version: 1,
  creado: '2026-12-22T10:00:00.000Z',
  organizador: 'Carmen',
  tablas: { grupos: [{ id: 1, nombre: 'Feria' }], participantes: [{ id: 3, grupo_id: 1 }], reglas: [], rondas: [{ id: 5 }], aportes: [], aceptaciones: [] },
};

/** SQLite real en memoria (node:sqlite) con la misma interfaz asíncrona que usa expo-sqlite. */
function baseEnMemoria(): SQLiteDatabase {
  const d = new DatabaseSync(':memory:');
  d.exec('PRAGMA foreign_keys = ON');
  for (const m of MIGRACIONES) d.exec(m);
  const db = {
    getAllAsync: async (sql: string, ...p: unknown[]) => d.prepare(sql).all(...(p as never[])),
    getFirstAsync: async (sql: string, ...p: unknown[]) => d.prepare(sql).get(...(p as never[])) ?? null,
    runAsync: async (sql: string, ...p: unknown[]) => {
      const r = d.prepare(sql).run(...(p as never[]));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    withTransactionAsync: async (fn: () => Promise<void>) => {
      d.exec('BEGIN');
      try {
        await fn();
        d.exec('COMMIT');
      } catch (e) {
        d.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db as unknown as SQLiteDatabase;
}

async function sembrar(db: SQLiteDatabase) {
  const f = '2026-12-01';
  const usuario = async (u: string, rol: string) => (await db.runAsync("INSERT INTO usuarios (usuario, nombre, rol, sal, clave_hash, creado_en) VALUES (?, ?, ?, 's', 'h', ?)", u, u, rol, f)).lastInsertRowId;
  const carmen = await usuario('carmen', 'organizador');
  const jorge = await usuario('jorge', 'participante');
  const g = (await db.runAsync('INSERT INTO grupos (nombre, monto_aporte, fecha_inicio, organizador_id) VALUES (?, 100, ?, ?)', 'Feria', f, carmen)).lastInsertRowId;
  const p = (await db.runAsync('INSERT INTO participantes (grupo_id, nombre, turno, usuario_id) VALUES (?, ?, 1, ?)', g, 'Jorge', jorge)).lastInsertRowId;
  const r = (await db.runAsync('INSERT INTO rondas (grupo_id, numero, beneficiario_id, fecha) VALUES (?, 1, ?, ?)', g, p, f)).lastInsertRowId;
  await db.runAsync('INSERT INTO aportes (ronda_id, participante_id, monto, pagado) VALUES (?, ?, 100, 1)', r, p);
  const rc = (await db.runAsync("INSERT INTO reclamos (participante_id, usuario_id, tema, detalle, creado_en, actualizado_en) VALUES (?, ?, 'Aporte', 'Pagué y no figura', ?, ?)", p, jorge, f, f)).lastInsertRowId;
  await db.runAsync('INSERT INTO favoritos (usuario_id, grupo_id, creado_en) VALUES (?, ?, ?)', carmen, g, f);
  await db.runAsync("INSERT INTO avisos (usuario_id, clave, tipo, titulo, mensaje, ruta, creado_en, leido_en) VALUES (?, ?, 'entrega', 'Pozo listo', 'Ronda 1', ?, ?, ?)", carmen, `entrega:r${r}`, `/ronda/${r}`, f, f);
  await db.runAsync("INSERT INTO avisos (usuario_id, clave, tipo, titulo, mensaje, ruta, creado_en, archivado) VALUES (?, ?, 'reclamo', 'Reclamo', 'Feria', '/reclamos', ?, 1)", carmen, `reclamo:${rc}`, f);
  return { carmen, jorge };
}

describe('respaldo', () => {
  it('lee un respaldo de la versión 1 (sin reclamos, favoritos ni avisos) y lo resume', () => {
    const r = leerRespaldo(JSON.stringify(valido));
    expect(resumenRespaldo(r)).toEqual({ grupos: 1, participantes: 1, rondas: 1, aportes: 0, reclamos: 0, favoritos: 0, avisos: 0 });
  });
  it('rechaza archivos que no son respaldos', () => {
    expect(() => leerRespaldo('no es json')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ formato: 'otro' }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ ...valido, tablas: { ...valido.tablas, aportes: [{ sinId: true }] } }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ ...valido, version: 2, tablas: { ...valido.tablas, avisos: [{ id: 1 }] } }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ ...valido, version: 2, tablas: { ...valido.tablas, favoritos: [{ grupo_id: 'x' }] } }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
  });
  it('rechaza versiones más nuevas', () => {
    expect(() => leerRespaldo(JSON.stringify({ ...valido, version: 9 }))).toThrow(/más nueva/);
  });
});

describe('traducirAviso', () => {
  const mapas = { grupos: new Map([[1, 11]]), participantes: new Map([[3, 33]]), rondas: new Map([[5, 55]]), reclamos: new Map([[7, 77]]) };
  it('lleva claves y rutas a los ids nuevos', () => {
    expect(traducirAviso('entrega:r5', '/ronda/5', mapas)).toEqual({ clave: 'entrega:r55', ruta: '/ronda/55' });
    expect(traducirAviso('vencido:g1:2', '/cobros', mapas)).toEqual({ clave: 'vencido:g11:2', ruta: '/cobros' });
    expect(traducirAviso('turno:p3:r4', '/mi/3', mapas)).toEqual({ clave: 'turno:p33:r4', ruta: '/mi/33' });
    expect(traducirAviso('reclamo:7:resuelto', '/reclamos', mapas)).toEqual({ clave: 'reclamo:77:resuelto', ruta: '/reclamos' });
    expect(traducirAviso('bienvenida', null, mapas)).toEqual({ clave: 'bienvenida', ruta: null });
  });
  it('descarta avisos que apuntan a algo que no viajó', () => {
    expect(traducirAviso('entrega:r9', '/ronda/9', mapas)).toBeNull();
    expect(traducirAviso('reclamo:1', '/reclamos', mapas)).toBeNull();
    expect(traducirAviso('vencido:g1:2', '/ronda/9', mapas)).toBeNull();
  });
});

describe('respaldo con la base real', () => {
  it('guarda y restaura reclamos, favoritos y avisos con los ids nuevos', async () => {
    const db = baseEnMemoria();
    const { carmen, jorge } = await sembrar(db);
    const archivo = JSON.stringify(await crearRespaldo(db, carmen, 'Carmen', new Date('2026-12-23T12:00:00Z')));
    const r = leerRespaldo(archivo);
    expect(resumenRespaldo(r)).toEqual({ grupos: 1, participantes: 1, rondas: 1, aportes: 1, reclamos: 1, favoritos: 1, avisos: 2 });

    // Se restaura en la misma cuenta: los ids cambian, los datos no.
    await restaurarRespaldo(db, carmen, r);
    const grupo = await db.getFirstAsync<{ id: number }>('SELECT id FROM grupos WHERE organizador_id = ?', carmen);
    const ronda = await db.getFirstAsync<{ id: number }>('SELECT id FROM rondas WHERE grupo_id = ?', grupo!.id);
    const reclamo = await db.getFirstAsync<{ id: number; usuario_id: number; detalle: string }>('SELECT id, usuario_id, detalle FROM reclamos');
    expect(reclamo).toMatchObject({ usuario_id: jorge, detalle: 'Pagué y no figura' });
    expect(await db.getAllAsync('SELECT grupo_id FROM favoritos WHERE usuario_id = ?', carmen)).toEqual([{ grupo_id: grupo!.id }]);
    const avisos = await db.getAllAsync<{ clave: string; ruta: string; leido_en: string | null; archivado: number }>('SELECT clave, ruta, leido_en, archivado FROM avisos WHERE usuario_id = ? ORDER BY id', carmen);
    expect(avisos).toEqual([
      { clave: `entrega:r${ronda!.id}`, ruta: `/ronda/${ronda!.id}`, leido_en: '2026-12-01', archivado: 0 },
      { clave: `reclamo:${reclamo!.id}`, ruta: '/reclamos', leido_en: null, archivado: 1 },
    ]);
    expect((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM grupos'))!.n).toBe(1);
  });

  it('en un teléfono sin la cuenta del participante, el reclamo queda a nombre del organizador', async () => {
    const origen = baseEnMemoria();
    const { carmen } = await sembrar(origen);
    const r = leerRespaldo(JSON.stringify(await crearRespaldo(origen, carmen, 'Carmen')));
    const destino = baseEnMemoria();
    const nueva = (await destino.runAsync("INSERT INTO usuarios (usuario, nombre, rol, sal, clave_hash, creado_en) VALUES ('ana', 'Ana', 'organizador', 's', 'h', '2026-12-01')")).lastInsertRowId;
    await restaurarRespaldo(destino, nueva, r);
    expect(await destino.getFirstAsync('SELECT usuario_id FROM reclamos')).toEqual({ usuario_id: nueva });
    expect((await destino.getAllAsync('SELECT id FROM avisos WHERE usuario_id = ?', nueva)).length).toBe(2);
  });
});
