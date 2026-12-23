/** Avisos, preferencias, favoritos, reclamos, historial y bienvenida guiada (migración v3). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { avisosOrganizador, avisosParticipante, avisosReclamos, recordatoriosOrganizador, recordatoriosParticipante, type AvisoNuevo, type GrupoParaAvisos, type PasanakuParaAvisos, type Recordatorio } from '../lib/avisos';
import { esEstadoReclamo, validarCambioEstado, validarReclamo, type EstadoReclamo } from '../lib/ayuda';
import { hoyISO } from '../lib/format';
import type { Movimiento } from '../lib/historial';
import { esPuntual, necesitaAceptar } from '../lib/pasanaku';
import { aFilas, leerPreferencias, type Preferencias } from '../lib/preferencias';
import type { Rol } from '../lib/roles';
import { deudasDe, listarGrupos, misPasanakus, resumenDe } from './consultas';

const ahora = () => new Date().toISOString();

// ---------- Preferencias ----------

export async function leerPrefs(db: SQLiteDatabase, usuarioId: number): Promise<Preferencias> {
  return leerPreferencias(await db.getAllAsync<{ clave: string; valor: string }>('SELECT clave, valor FROM preferencias WHERE usuario_id = ?', usuarioId));
}

export async function guardarPrefs(db: SQLiteDatabase, usuarioId: number, cambios: Partial<Preferencias>): Promise<void> {
  for (const f of aFilas(cambios)) {
    await db.runAsync('INSERT INTO preferencias (usuario_id, clave, valor) VALUES (?, ?, ?) ON CONFLICT(usuario_id, clave) DO UPDATE SET valor = excluded.valor', usuarioId, f.clave, f.valor);
  }
}

// ---------- Bienvenida guiada (una vez por teléfono) ----------

export async function bienvenidaVista(db: SQLiteDatabase): Promise<boolean> {
  return !!(await db.getFirstAsync("SELECT valor FROM sesion WHERE clave = 'bienvenida'"));
}

export async function marcarBienvenida(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('bienvenida', '1') ON CONFLICT(clave) DO UPDATE SET valor = '1'");
}

// ---------- Favoritos ----------

export async function listarFavoritos(db: SQLiteDatabase, usuarioId: number): Promise<number[]> {
  return (await db.getAllAsync<{ grupo_id: number }>('SELECT grupo_id FROM favoritos WHERE usuario_id = ? ORDER BY creado_en', usuarioId)).map((f) => f.grupo_id);
}

/** Marca o desmarca; devuelve true si quedó como favorito. */
export async function alternarFavorito(db: SQLiteDatabase, usuarioId: number, grupoId: number): Promise<boolean> {
  const r = await db.runAsync('DELETE FROM favoritos WHERE usuario_id = ? AND grupo_id = ?', usuarioId, grupoId);
  if (r.changes) return false;
  await db.runAsync('INSERT INTO favoritos (usuario_id, grupo_id, creado_en) VALUES (?, ?, ?)', usuarioId, grupoId, ahora());
  return true;
}

// ---------- Reclamos ----------

export type Reclamo = {
  id: number;
  participante_id: number;
  usuario_id: number;
  tema: string;
  detalle: string;
  estado: EstadoReclamo;
  respuesta: string | null;
  creado_en: string;
  actualizado_en: string;
  grupo: string;
  grupo_id: number;
  autor: string;
  telefono: string | null;
};

const SELECT_RECLAMO = `SELECT rc.*, g.nombre AS grupo, g.id AS grupo_id, p.nombre AS autor, p.telefono
  FROM reclamos rc JOIN participantes p ON p.id = rc.participante_id JOIN grupos g ON g.id = p.grupo_id`;

export function reclamosDeParticipante(db: SQLiteDatabase, usuarioId: number): Promise<Reclamo[]> {
  return db.getAllAsync<Reclamo>(`${SELECT_RECLAMO} WHERE rc.usuario_id = ? ORDER BY rc.actualizado_en DESC, rc.id DESC`, usuarioId);
}

export function reclamosDeOrganizador(db: SQLiteDatabase, organizadorId: number): Promise<Reclamo[]> {
  return db.getAllAsync<Reclamo>(`${SELECT_RECLAMO} WHERE g.organizador_id = ? ORDER BY CASE rc.estado WHEN 'abierto' THEN 0 WHEN 'en_revision' THEN 1 ELSE 2 END, rc.actualizado_en DESC`, organizadorId);
}

/** Un participante reclama en un pasanaku suyo. */
export async function crearReclamo(db: SQLiteDatabase, usuarioId: number, d: { participanteId: number | null; tema: string; detalle: string }): Promise<number> {
  const errores = validarReclamo(d);
  const primero = Object.values(errores)[0];
  if (primero) throw new Error(primero);
  const p = await db.getFirstAsync('SELECT id FROM participantes WHERE id = ? AND usuario_id = ?', d.participanteId, usuarioId);
  if (!p) throw new Error('Ese pasanaku no es tuyo');
  const f = ahora();
  const r = await db.runAsync('INSERT INTO reclamos (participante_id, usuario_id, tema, detalle, creado_en, actualizado_en) VALUES (?, ?, ?, ?, ?, ?)', d.participanteId, usuarioId, d.tema, d.detalle.trim(), f, f);
  return r.lastInsertRowId;
}

/** El organizador del grupo avanza el estado (y responde al resolver). */
export async function cambiarEstadoReclamo(db: SQLiteDatabase, organizadorId: number, reclamoId: number, nuevo: EstadoReclamo, respuesta: string): Promise<void> {
  const r = await db.getFirstAsync<{ estado: string }>(
    'SELECT rc.estado FROM reclamos rc JOIN participantes p ON p.id = rc.participante_id JOIN grupos g ON g.id = p.grupo_id WHERE rc.id = ? AND g.organizador_id = ?',
    reclamoId,
    organizadorId,
  );
  if (!r || !esEstadoReclamo(r.estado)) throw new Error('El reclamo ya no existe');
  const error = validarCambioEstado(r.estado, nuevo, respuesta);
  if (error) throw new Error(error);
  await db.runAsync('UPDATE reclamos SET estado = ?, respuesta = COALESCE(?, respuesta), actualizado_en = ? WHERE id = ?', nuevo, respuesta.trim() || null, ahora(), reclamoId);
}

/** El participante retira un reclamo que todavía no se revisó. */
export async function borrarReclamo(db: SQLiteDatabase, usuarioId: number, reclamoId: number): Promise<void> {
  await db.runAsync("DELETE FROM reclamos WHERE id = ? AND usuario_id = ? AND estado = 'abierto'", reclamoId, usuarioId);
}

// ---------- Avisos ----------

export type FilaAviso = { id: number; clave: string; tipo: string; titulo: string; mensaje: string; ruta: string | null; creado_en: string; leido_en: string | null };

async function entradaOrganizador(db: SQLiteDatabase, usuarioId: number, hoy: string): Promise<GrupoParaAvisos[]> {
  const grupos = await listarGrupos(db, usuarioId);
  return grupos.map((g) => {
    const r = resumenDe(g, hoy);
    const a = r.actual;
    return {
      grupoId: g.grupo.id,
      nombre: g.grupo.nombre,
      actual: a && a.beneficiarioId != null ? { id: a.id, numero: a.numero, fecha: a.fecha, faltan: Math.max(0, g.participantes.length - r.pagaronActual), completa: r.pozo > 0 && r.recaudadoActual >= r.pozo } : null,
      deudores: deudasDe(g, hoy),
    };
  });
}

async function entradaParticipante(db: SQLiteDatabase, usuarioId: number, hoy: string): Promise<PasanakuParaAvisos[]> {
  const mios = await misPasanakus(db, usuarioId, hoy);
  return mios.map((m) => ({
    participanteId: m.participanteId,
    grupo: m.datos.grupo.nombre,
    cuota: m.vista.yo.cuota,
    calendario: m.vista.calendario,
    rondasDebo: m.vista.rondasDebo,
    reglasPendientes: necesitaAceptar(m.regla?.version ?? null, m.versionAceptada) ? (m.regla?.version ?? null) : null,
  }));
}

/** Calcula los avisos de la cuenta a partir de sus datos. */
export async function calcularAvisos(db: SQLiteDatabase, usuarioId: number, rol: Rol, diasAntes: number, hoy = hoyISO()): Promise<AvisoNuevo[]> {
  if (rol === 'organizador') {
    const reclamos = await reclamosDeOrganizador(db, usuarioId);
    return [...avisosReclamos(reclamos, 'organizador'), ...avisosOrganizador(await entradaOrganizador(db, usuarioId, hoy), hoy, diasAntes)];
  }
  const reclamos = await reclamosDeParticipante(db, usuarioId);
  return [...avisosReclamos(reclamos, 'participante'), ...avisosParticipante(await entradaParticipante(db, usuarioId, hoy), hoy, diasAntes)];
}

/** Notificaciones del teléfono a programar para la cuenta. */
export async function calcularRecordatorios(db: SQLiteDatabase, usuarioId: number, rol: Rol, diasAntes: number, hoy = hoyISO()): Promise<Recordatorio[]> {
  return rol === 'organizador' ? recordatoriosOrganizador(await entradaOrganizador(db, usuarioId, hoy), hoy) : recordatoriosParticipante(await entradaParticipante(db, usuarioId, hoy), hoy, diasAntes);
}

/** Guarda los avisos nuevos (los ya conocidos se ignoran) y devuelve la lista sin archivar. */
export async function sincronizarAvisos(db: SQLiteDatabase, usuarioId: number, nuevos: AvisoNuevo[]): Promise<FilaAviso[]> {
  const f = ahora();
  for (const a of nuevos) {
    await db.runAsync('INSERT OR IGNORE INTO avisos (usuario_id, clave, tipo, titulo, mensaje, ruta, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?)', usuarioId, a.clave, a.tipo, a.titulo, a.mensaje, a.ruta, f);
  }
  return listarAvisos(db, usuarioId);
}

export function listarAvisos(db: SQLiteDatabase, usuarioId: number): Promise<FilaAviso[]> {
  return db.getAllAsync<FilaAviso>('SELECT id, clave, tipo, titulo, mensaje, ruta, creado_en, leido_en FROM avisos WHERE usuario_id = ? AND archivado = 0 ORDER BY creado_en DESC, id DESC', usuarioId);
}

export async function contarSinLeer(db: SQLiteDatabase, usuarioId: number): Promise<number> {
  return (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM avisos WHERE usuario_id = ? AND archivado = 0 AND leido_en IS NULL', usuarioId))?.n ?? 0;
}

export async function marcarAviso(db: SQLiteDatabase, usuarioId: number, id: number, leido: boolean): Promise<void> {
  await db.runAsync('UPDATE avisos SET leido_en = ? WHERE id = ? AND usuario_id = ?', leido ? ahora() : null, id, usuarioId);
}

export async function marcarTodosLeidos(db: SQLiteDatabase, usuarioId: number): Promise<number> {
  return (await db.runAsync('UPDATE avisos SET leido_en = ? WHERE usuario_id = ? AND leido_en IS NULL AND archivado = 0', ahora(), usuarioId)).changes;
}

/** Archivar oculta el aviso (y no vuelve: la clave sigue guardada). Se puede deshacer. */
export async function archivarAviso(db: SQLiteDatabase, usuarioId: number, id: number, archivado: boolean): Promise<void> {
  await db.runAsync('UPDATE avisos SET archivado = ?, leido_en = COALESCE(leido_en, ?) WHERE id = ? AND usuario_id = ?', archivado ? 1 : 0, ahora(), id, usuarioId);
}

// ---------- Historial ----------

type FilaMov = { aporte_id: number; fecha: string; monto: number; metodo: string; comprobante: string | null; participante: string; grupo_id: number; grupo: string; ronda_id: number; numero: number; fecha_limite: string };
type FilaEntrega = { ronda_id: number; numero: number; entregada_en: string; monto_entregado: number | null; beneficiario: string | null; grupo_id: number; grupo: string };

const aporteAMov = (f: FilaMov, titulo: string): Movimiento => ({
  id: `a${f.aporte_id}`,
  tipo: 'aporte',
  fecha: f.fecha.slice(0, 10),
  monto: f.monto,
  titulo,
  detalle: `Ronda ${f.numero}${f.comprobante ? ` · ${f.comprobante}` : ''}`,
  grupoId: f.grupo_id,
  grupo: f.grupo,
  aporteId: f.aporte_id,
  rondaId: f.ronda_id,
  aTiempo: esPuntual(f.fecha, f.fecha_limite),
});

const entregaAMov = (f: FilaEntrega, titulo: string): Movimiento => ({
  id: `e${f.ronda_id}`,
  tipo: 'entrega',
  fecha: f.entregada_en.slice(0, 10),
  monto: f.monto_entregado ?? 0,
  titulo,
  detalle: `Ronda ${f.numero}`,
  grupoId: f.grupo_id,
  grupo: f.grupo,
  aporteId: null,
  rondaId: f.ronda_id,
  aTiempo: null,
});

const SELECT_APORTES = `SELECT a.id AS aporte_id, a.fecha, a.monto, a.metodo, a.comprobante, p.nombre AS participante, g.id AS grupo_id, g.nombre AS grupo, r.id AS ronda_id, r.numero, r.fecha AS fecha_limite
  FROM aportes a JOIN rondas r ON r.id = a.ronda_id JOIN grupos g ON g.id = r.grupo_id JOIN participantes p ON p.id = a.participante_id`;
const SELECT_ENTREGAS = `SELECT r.id AS ronda_id, r.numero, r.entregada_en, r.monto_entregado, p.nombre AS beneficiario, g.id AS grupo_id, g.nombre AS grupo
  FROM rondas r JOIN grupos g ON g.id = r.grupo_id LEFT JOIN participantes p ON p.id = r.beneficiario_id`;

/** Aportes cobrados y pozos entregados en los pasanakus del organizador. */
export async function movimientosOrganizador(db: SQLiteDatabase, organizadorId: number): Promise<Movimiento[]> {
  const aportes = await db.getAllAsync<FilaMov>(`${SELECT_APORTES} WHERE g.organizador_id = ?`, organizadorId);
  const entregas = await db.getAllAsync<FilaEntrega>(`${SELECT_ENTREGAS} WHERE g.organizador_id = ? AND r.entregada_en IS NOT NULL`, organizadorId);
  return [...aportes.map((f) => aporteAMov(f, `Aporte de ${f.participante}`)), ...entregas.map((f) => entregaAMov(f, `Pozo para ${f.beneficiario ?? 'sin asignar'}`))];
}

/** Aportes del participante y pozos que recibió. */
export async function movimientosParticipante(db: SQLiteDatabase, usuarioId: number): Promise<Movimiento[]> {
  const aportes = await db.getAllAsync<FilaMov>(`${SELECT_APORTES} WHERE p.usuario_id = ?`, usuarioId);
  const entregas = await db.getAllAsync<FilaEntrega>(`${SELECT_ENTREGAS} WHERE r.entregada_en IS NOT NULL AND p.usuario_id = ?`, usuarioId);
  return [...aportes.map((f) => aporteAMov(f, 'Tu aporte')), ...entregas.map((f) => entregaAMov(f, 'Recibiste el pozo'))];
}
