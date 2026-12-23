import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Respaldo de los pasanakus de un organizador en un archivo JSON (F4-T2). Al restaurar se reemplazan
 * sus pasanakus por los del archivo; los ids se renumeran para no chocar con los de otras cuentas
 * del mismo teléfono. Las cuentas de participantes no viajan en el respaldo (se vuelven a crear).
 * Desde la versión 2 también viajan los reclamos de sus pasanakus, sus favoritos y sus avisos.
 */
export const FORMATO = 'pasanakuya-respaldo';
export const VERSION_RESPALDO = 2;

type FilaJson = Record<string, string | number | null>;

export type Respaldo = {
  formato: typeof FORMATO;
  version: number;
  creado: string;
  organizador: string;
  tablas: {
    grupos: FilaJson[];
    participantes: FilaJson[];
    reglas: FilaJson[];
    rondas: FilaJson[];
    aportes: FilaJson[];
    aceptaciones: FilaJson[];
    reclamos: FilaJson[];
    favoritos: FilaJson[];
    avisos: FilaJson[];
  };
};

export const MENSAJE_ARCHIVO_INVALIDO = 'El archivo no es un respaldo de PasanakuYa';

const TABLAS = ['grupos', 'participantes', 'reglas', 'rondas', 'aportes', 'aceptaciones', 'reclamos'] as const;
/** Tablas que llegaron en la versión 2: un respaldo de la versión 1 no las trae y quedan vacías. */
const OPCIONALES = ['reclamos', 'favoritos', 'avisos'] as const;

export async function crearRespaldo(db: SQLiteDatabase, organizadorId: number, nombre: string, ahora = new Date()): Promise<Respaldo> {
  const g = 'SELECT id FROM grupos WHERE organizador_id = ?';
  const tablas: Respaldo['tablas'] = {
    grupos: await db.getAllAsync<FilaJson>('SELECT * FROM grupos WHERE organizador_id = ? ORDER BY id', organizadorId),
    participantes: await db.getAllAsync<FilaJson>(`SELECT * FROM participantes WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    reglas: await db.getAllAsync<FilaJson>(`SELECT * FROM reglas WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    rondas: await db.getAllAsync<FilaJson>(`SELECT * FROM rondas WHERE grupo_id IN (${g}) ORDER BY id`, organizadorId),
    aportes: await db.getAllAsync<FilaJson>(`SELECT * FROM aportes WHERE ronda_id IN (SELECT id FROM rondas WHERE grupo_id IN (${g})) ORDER BY id`, organizadorId),
    aceptaciones: await db.getAllAsync<FilaJson>(`SELECT * FROM aceptaciones WHERE regla_id IN (SELECT id FROM reglas WHERE grupo_id IN (${g})) ORDER BY id`, organizadorId),
    reclamos: await db.getAllAsync<FilaJson>(`SELECT * FROM reclamos WHERE participante_id IN (SELECT id FROM participantes WHERE grupo_id IN (${g})) ORDER BY id`, organizadorId),
    favoritos: await db.getAllAsync<FilaJson>(`SELECT * FROM favoritos WHERE usuario_id = ? AND grupo_id IN (${g}) ORDER BY creado_en`, organizadorId, organizadorId),
    avisos: await db.getAllAsync<FilaJson>('SELECT * FROM avisos WHERE usuario_id = ? ORDER BY id', organizadorId),
  };
  return { formato: FORMATO, version: VERSION_RESPALDO, creado: ahora.toISOString(), organizador: nombre, tablas };
}

const esFila = (f: unknown): f is FilaJson => !!f && typeof f === 'object' && !Array.isArray(f);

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
  const tablas = { ...(r.tablas as Record<string, unknown>) };
  for (const t of OPCIONALES) if (tablas[t] === undefined) tablas[t] = [];
  for (const t of TABLAS) {
    const filas = tablas[t];
    if (!Array.isArray(filas) || filas.some((f) => !esFila(f) || typeof f.id !== 'number')) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  }
  if (!Array.isArray(tablas.favoritos) || tablas.favoritos.some((f) => !esFila(f) || typeof f.grupo_id !== 'number')) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  if (!Array.isArray(tablas.avisos) || tablas.avisos.some((f) => !esFila(f) || typeof f.clave !== 'string')) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  return { ...(r as Respaldo), tablas: tablas as Respaldo['tablas'] };
}

export type ResumenRespaldo = { grupos: number; participantes: number; rondas: number; aportes: number; reclamos: number; favoritos: number; avisos: number };

export function resumenRespaldo(r: Respaldo): ResumenRespaldo {
  const t = r.tablas;
  return {
    grupos: t.grupos.length,
    participantes: t.participantes.length,
    rondas: t.rondas.length,
    aportes: t.aportes.length,
    reclamos: t.reclamos?.length ?? 0,
    favoritos: t.favoritos?.length ?? 0,
    avisos: t.avisos?.length ?? 0,
  };
}

/** Ids viejos → ids nuevos de cada tabla restaurada. */
export type MapasIds = { grupos: Map<number, number>; participantes: Map<number, number>; rondas: Map<number, number>; reclamos: Map<number, number> };

/**
 * Traduce la clave y la ruta de un aviso a los ids nuevos (por ejemplo `entrega:r5` → `entrega:r12`).
 * Devuelve null si el aviso apunta a algo que no viajó en el respaldo: ese aviso no se restaura.
 */
export function traducirAviso(clave: string, ruta: string | null, mapas: MapasIds): { clave: string; ruta: string | null } | null {
  const id = (mapa: Map<number, number>, viejo: string) => mapa.get(Number(viejo));
  let nueva: string | null = clave;
  let m: RegExpMatchArray | null;
  if ((m = clave.match(/^vencido:g(\d+)(:.*)?$/))) {
    const n = id(mapas.grupos, m[1]);
    nueva = n == null ? null : `vencido:g${n}${m[2] ?? ''}`;
  } else if ((m = clave.match(/^(entrega|por_vencer):r(\d+)$/))) {
    const n = id(mapas.rondas, m[2]);
    nueva = n == null ? null : `${m[1]}:r${n}`;
  } else if ((m = clave.match(/^(vencido|por_vencer|turno|reglas):p(\d+)(:.*)?$/))) {
    const n = id(mapas.participantes, m[2]);
    nueva = n == null ? null : `${m[1]}:p${n}${m[3] ?? ''}`;
  } else if ((m = clave.match(/^reclamo:(\d+)(:.*)?$/))) {
    const n = id(mapas.reclamos, m[1]);
    nueva = n == null ? null : `reclamo:${n}${m[2] ?? ''}`;
  }
  if (nueva == null) return null;

  let nuevaRuta = ruta;
  const RUTAS: [RegExp, keyof MapasIds][] = [
    [/^\/ronda\/(\d+)$/, 'rondas'],
    [/^\/pasanaku\/(\d+)$/, 'grupos'],
    [/^\/mi\/(\d+)$/, 'participantes'],
    [/^\/participante\/(\d+)$/, 'participantes'],
  ];
  for (const [patron, tabla] of RUTAS) {
    const r = ruta?.match(patron);
    if (!r) continue;
    const n = id(mapas[tabla], r[1]);
    if (n == null) return null;
    nuevaRuta = ruta!.replace(r[1], String(n));
  }
  return { clave: nueva, ruta: nuevaRuta };
}

const NOMBRE_COLUMNA = /^[a-z_][a-z0-9_]*$/;

/** Columnas que apuntan a otra tabla del respaldo: se traducen al id nuevo. */
const REFERENCIAS: Record<string, Record<string, (typeof TABLAS)[number]>> = {
  participantes: { grupo_id: 'grupos' },
  reglas: { grupo_id: 'grupos' },
  rondas: { grupo_id: 'grupos', beneficiario_id: 'participantes' },
  aportes: { ronda_id: 'rondas', participante_id: 'participantes' },
  aceptaciones: { participante_id: 'participantes', regla_id: 'reglas' },
  reclamos: { participante_id: 'participantes' },
};

/** Valores de una fila del archivo que caben en la tabla: sin id, sin columnas desconocidas ni objetos. */
function valoresDe(fila: FilaJson, columnas: Set<string>, conId = false) {
  const valores: Record<string, string | number | null> = {};
  for (const [c, v] of Object.entries(fila)) {
    if ((c === 'id' && !conId) || !NOMBRE_COLUMNA.test(c) || !columnas.has(c)) continue;
    valores[c] = v === undefined || (typeof v === 'object' && v !== null) ? null : v;
  }
  return valores;
}

async function insertar(db: SQLiteDatabase, tabla: string, valores: Record<string, string | number | null>, ignorar = false) {
  const claves = Object.keys(valores);
  return db.runAsync(`INSERT ${ignorar ? 'OR IGNORE ' : ''}INTO ${tabla} (${claves.join(', ')}) VALUES (${claves.map(() => '?').join(', ')})`, ...claves.map((c) => valores[c]));
}

async function columnasDe(db: SQLiteDatabase, tabla: string) {
  return new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${tabla})`)).map((c) => c.name));
}

/** Reemplaza los pasanakus del organizador por los del respaldo, en una sola transacción. */
export async function restaurarRespaldo(db: SQLiteDatabase, organizadorId: number, r: Respaldo): Promise<void> {
  await db.withTransactionAsync(async () => {
    const g = 'SELECT id FROM grupos WHERE organizador_id = ?';
    const p = `SELECT id FROM participantes WHERE grupo_id IN (${g})`;
    await db.runAsync(`DELETE FROM reclamos WHERE participante_id IN (${p})`, organizadorId);
    await db.runAsync(`DELETE FROM aceptaciones WHERE participante_id IN (${p})`, organizadorId);
    await db.runAsync(`DELETE FROM aportes WHERE ronda_id IN (SELECT id FROM rondas WHERE grupo_id IN (${g}))`, organizadorId);
    await db.runAsync(`DELETE FROM rondas WHERE grupo_id IN (${g})`, organizadorId);
    await db.runAsync(`DELETE FROM reglas WHERE grupo_id IN (${g})`, organizadorId);
    await db.runAsync(`DELETE FROM participantes WHERE grupo_id IN (${g})`, organizadorId);
    await db.runAsync('DELETE FROM favoritos WHERE usuario_id = ?', organizadorId);
    await db.runAsync('DELETE FROM avisos WHERE usuario_id = ?', organizadorId);
    await db.runAsync('DELETE FROM grupos WHERE organizador_id = ?', organizadorId);

    const usuarios = new Set((await db.getAllAsync<{ id: number }>('SELECT id FROM usuarios')).map((u) => u.id));
    const nuevos: Record<string, Map<number, number>> = {};
    for (const t of TABLAS) {
      nuevos[t] = new Map();
      const columnas = await columnasDe(db, t);
      for (const fila of r.tablas[t] ?? []) {
        const valores = valoresDe(fila, columnas);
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
        // El reclamo queda a nombre de quien lo hizo si esa cuenta existe en este teléfono; si no, del organizador.
        if (t === 'reclamos' && !usuarios.has(Number(valores.usuario_id))) valores.usuario_id = organizadorId;
        const res = await insertar(db, t, valores);
        nuevos[t].set(Number(fila.id), res.lastInsertRowId);
      }
    }

    const colFavoritos = await columnasDe(db, 'favoritos');
    for (const fila of r.tablas.favoritos ?? []) {
      const grupo = nuevos.grupos.get(Number(fila.grupo_id));
      if (grupo == null) continue;
      await insertar(db, 'favoritos', { ...valoresDe(fila, colFavoritos), usuario_id: organizadorId, grupo_id: grupo }, true);
    }

    const mapas: MapasIds = { grupos: nuevos.grupos, participantes: nuevos.participantes, rondas: nuevos.rondas, reclamos: nuevos.reclamos };
    const colAvisos = await columnasDe(db, 'avisos');
    for (const fila of r.tablas.avisos ?? []) {
      const traducido = traducirAviso(String(fila.clave), typeof fila.ruta === 'string' ? fila.ruta : null, mapas);
      if (!traducido) continue;
      await insertar(db, 'avisos', { ...valoresDe(fila, colAvisos), usuario_id: organizadorId, clave: traducido.clave, ruta: traducido.ruta }, true);
    }
  });
}
