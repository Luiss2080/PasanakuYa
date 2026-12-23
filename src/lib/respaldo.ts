import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Respaldo de los pasanakus de un organizador en un archivo JSON (F4-T2). Al restaurar se reemplazan
 * sus pasanakus por los del archivo; los ids se renumeran para no chocar con los de otras cuentas
 * del mismo teléfono. Las cuentas de participantes no viajan en el respaldo (se vuelven a crear).
 */
export const FORMATO = 'pasanakuya-respaldo';
export const VERSION_RESPALDO = 1;

type FilaJson = Record<string, string | number | null>;

export type Respaldo = {
  formato: typeof FORMATO;
  version: number;
  creado: string;
  organizador: string;
  tablas: { grupos: FilaJson[]; participantes: FilaJson[]; reglas: FilaJson[]; rondas: FilaJson[]; aportes: FilaJson[]; aceptaciones: FilaJson[] };
};

export const MENSAJE_ARCHIVO_INVALIDO = 'El archivo no es un respaldo de PasanakuYa';

const TABLAS = ['grupos', 'participantes', 'reglas', 'rondas', 'aportes', 'aceptaciones'] as const;

export async function crearRespaldo(db: SQLiteDatabase, organizadorId: number, nombre: string, ahora = new Date()): Promise<Respaldo> {
  const g = 'SELECT id FROM grupos WHERE organizador_id = ?';
  const tablas: Respaldo['tablas'] = {
    grupos: await db.getAllAsync<FilaJson>('SELECT * FROM grupos WHERE organizador_id = ? ORDER BY id', organizadorId),
    participantes: await db.getAllAsync<FilaJson>(`SELECT * FROM participantes WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    reglas: await db.getAllAsync<FilaJson>(`SELECT * FROM reglas WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    rondas: await db.getAllAsync<FilaJson>(`SELECT * FROM rondas WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    aportes: await db.getAllAsync<FilaJson>(`SELECT * FROM aportes WHERE ronda_id IN (SELECT id FROM rondas WHERE grupo_id IN (${g})) ORDER BY id`, organizadorId),
    aceptaciones: await db.getAllAsync<FilaJson>(`SELECT * FROM aceptaciones WHERE regla_id IN (SELECT id FROM reglas WHERE grupo_id IN (${g})) ORDER BY id`, organizadorId),
  };
  return { formato: FORMATO, version: VERSION_RESPALDO, creado: ahora.toISOString(), organizador: nombre, tablas };
}

/** Lee y valida el texto de un respaldo; lanza un error con mensaje claro si no sirve. */
export function leerRespaldo(texto: string): Respaldo {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  }
  const r = datos as Partial<Respaldo>;
  if (!r || typeof r !== 'object' || r.formato !== FORMATO || typeof r.tablas !== 'object' || !r.tablas) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  if (typeof r.version !== 'number' || r.version > VERSION_RESPALDO) throw new Error('El respaldo es de una versión más nueva de la app. Actualiza PasanakuYa');
  for (const t of TABLAS) {
    const filas = (r.tablas as Record<string, unknown>)[t];
    if (!Array.isArray(filas) || filas.some((f) => !f || typeof f !== 'object' || Array.isArray(f) || typeof (f as FilaJson).id !== 'number')) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  }
  return r as Respaldo;
}

export function resumenRespaldo(r: Respaldo): { grupos: number; participantes: number; rondas: number; aportes: number } {
  return { grupos: r.tablas.grupos.length, participantes: r.tablas.participantes.length, rondas: r.tablas.rondas.length, aportes: r.tablas.aportes.length };
}

const NOMBRE_COLUMNA = /^[a-z_][a-z0-9_]*$/;

/** Columnas que apuntan a otra tabla del respaldo: se traducen al id nuevo. */
const REFERENCIAS: Record<string, Record<string, (typeof TABLAS)[number]>> = {
  participantes: { grupo_id: 'grupos' },
  reglas: { grupo_id: 'grupos' },
  rondas: { grupo_id: 'grupos', beneficiario_id: 'participantes' },
  aportes: { ronda_id: 'rondas', participante_id: 'participantes' },
  aceptaciones: { participante_id: 'participantes', regla_id: 'reglas' },
};

/** Reemplaza los pasanakus del organizador por los del respaldo, en una sola transacción. */
export async function restaurarRespaldo(db: SQLiteDatabase, organizadorId: number, r: Respaldo): Promise<void> {
  await db.withTransactionAsync(async () => {
    const g = 'SELECT id FROM grupos WHERE organizador_id = ?';
    await db.runAsync(`DELETE FROM aportes WHERE ronda_id IN (SELECT id FROM rondas WHERE grupo_id IN (${g}))`, organizadorId);
    await db.runAsync(`DELETE FROM rondas WHERE grupo_id IN (${g})`, organizadorId);
    await db.runAsync('DELETE FROM grupos WHERE organizador_id = ?', organizadorId);

    const nuevos: Record<string, Map<number, number>> = {};
    for (const t of TABLAS) {
      nuevos[t] = new Map();
      const columnas = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
      for (const fila of r.tablas[t]) {
        const valores: Record<string, string | number | null> = {};
        for (const [c, v] of Object.entries(fila)) {
          if (c === 'id' || !NOMBRE_COLUMNA.test(c) || !columnas.has(c)) continue;
          valores[c] = v === undefined || (typeof v === 'object' && v !== null) ? null : v;
        }
        for (const [col, destino] of Object.entries(REFERENCIAS[t] ?? {})) {
          const viejo = valores[col];
          if (viejo == null) continue;
          const nuevo = nuevos[destino].get(Number(viejo));
          if (nuevo == null) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
          valores[col] = nuevo;
        }
        if (t === 'grupos') valores.organizador_id = organizadorId;
        // La cuenta del participante y el enlace no se restauran: el organizador los vuelve a dar.
        if (t === 'participantes') {
          valores.usuario_id = null;
          valores.token = null;
        }
        const claves = Object.keys(valores);
        const res = await db.runAsync(`INSERT INTO ${t} (${claves.join(', ')}) VALUES (${claves.map(() => '?').join(', ')})`, ...claves.map((c) => valores[c]));
        nuevos[t].set(Number(fila.id), res.lastInsertRowId);
      }
    }
  });
}
