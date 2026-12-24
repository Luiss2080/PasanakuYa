/** Consultas y escrituras de la base local. Las reglas viven en src/lib/pasanaku.ts. */
import type { SQLiteDatabase } from 'expo-sqlite';

import { hoyISO } from '../lib/format';
import {
  deudas,
  esFrecuencia,
  fechasRondas,
  generarToken,
  resumenGrupo,
  type AporteDatos,
  type Deuda,
  type Frecuencia,
  type ParticipanteDatos,
  type Resumen,
  type RondaDatos,
} from '../lib/pasanaku';
import { validarClave, validarUsuario } from '../lib/roles';
import { buscarUsuario, crearUsuario } from './cuentas';

// ---------- Tipos ----------

export type Grupo = {
  id: number;
  nombre: string;
  monto_aporte: number;
  frecuencia: Frecuencia;
  fecha_inicio: string;
  descripcion: string | null;
  categoria: string;
  organizador_id: number | null;
};

export type Participante = {
  id: number;
  grupo_id: number;
  nombre: string;
  telefono: string | null;
  turno: number | null;
  cupos: number;
  usuario_id: number | null;
  token: string | null;
  nota: string | null;
  token_creado?: string | null;
};

export type Ronda = { id: number; grupo_id: number; numero: number; beneficiario_id: number | null; fecha: string; entregada_en: string | null; monto_entregado: number | null };

export type Aporte = {
  id: number;
  ronda_id: number;
  participante_id: number;
  monto: number;
  fecha: string;
  metodo: string;
  nota: string | null;
  comprobante: string | null;
  registrado_en: string | null;
};

export type DatosGrupo = { grupo: Grupo; participantes: Participante[]; rondas: Ronda[]; aportes: Aporte[] };

export const aRonda = (r: Ronda): RondaDatos => ({ id: r.id, numero: r.numero, fecha: r.fecha, beneficiarioId: r.beneficiario_id, entregadaEn: r.entregada_en });
export const aAporte = (a: Aporte): AporteDatos => ({ rondaId: a.ronda_id, participanteId: a.participante_id, monto: a.monto, fecha: a.fecha });
const aParticipante = (p: Participante): ParticipanteDatos => ({ id: p.id, nombre: p.nombre, cupos: p.cupos });

export function resumenDe(d: DatosGrupo, hoy = hoyISO()): Resumen {
  return resumenGrupo({ monto: d.grupo.monto_aporte, participantes: d.participantes.map(aParticipante), rondas: d.rondas.map(aRonda), aportes: d.aportes.map(aAporte), hoy });
}

export function deudasDe(d: DatosGrupo, hoy = hoyISO()): Deuda[] {
  return deudas({ monto: d.grupo.monto_aporte, participantes: d.participantes.map(aParticipante), rondas: d.rondas.map(aRonda), aportes: d.aportes.map(aAporte), hoy });
}

export const ahora = () => new Date().toISOString();

// ---------- Carga ----------

/** Carga varios grupos con sus participantes, rondas y aportes en cuatro consultas. */
async function cargarGrupos(db: SQLiteDatabase, grupos: Grupo[]): Promise<DatosGrupo[]> {
  if (!grupos.length) return [];
  const ids = grupos.map((g) => g.id);
  const marcas = ids.map(() => '?').join(', ');
  const participantes = await db.getAllAsync<Participante>(`SELECT * FROM participantes WHERE grupo_id IN (${marcas}) ORDER BY COALESCE(turno, 999), id`, ...ids);
  const rondas = await db.getAllAsync<Ronda>(`SELECT * FROM rondas WHERE grupo_id IN (${marcas}) ORDER BY numero`, ...ids);
  const aportes = await db.getAllAsync<Aporte>(
    `SELECT a.* FROM aportes a JOIN rondas r ON r.id = a.ronda_id WHERE r.grupo_id IN (${marcas}) ORDER BY a.fecha, a.id`,
    ...ids,
  );
  const rondaGrupo = new Map(rondas.map((r) => [r.id, r.grupo_id]));
  return grupos.map((grupo) => ({
    grupo,
    participantes: participantes.filter((p) => p.grupo_id === grupo.id),
    rondas: rondas.filter((r) => r.grupo_id === grupo.id),
    aportes: aportes.filter((a) => rondaGrupo.get(a.ronda_id) === grupo.id),
  }));
}

export async function cargarGrupo(db: SQLiteDatabase, id: number): Promise<DatosGrupo | null> {
  const grupo = await db.getFirstAsync<Grupo>('SELECT * FROM grupos WHERE id = ?', id);
  if (!grupo) return null;
  return (await cargarGrupos(db, [grupo]))[0];
}

export async function listarGrupos(db: SQLiteDatabase, organizadorId: number): Promise<DatosGrupo[]> {
  const grupos = await db.getAllAsync<Grupo>('SELECT * FROM grupos WHERE organizador_id = ? ORDER BY id DESC', organizadorId);
  return cargarGrupos(db, grupos);
}

// ---------- Grupos ----------

export type DatosFormGrupo = { nombre: string; monto: number; frecuencia: Frecuencia; fechaInicio: string; descripcion: string; categoria: string; reglas: string };

export async function crearGrupo(db: SQLiteDatabase, organizadorId: number, d: DatosFormGrupo): Promise<number> {
  if (!esFrecuencia(d.frecuencia)) throw new Error('Frecuencia no válida');
  let id = 0;
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      'INSERT INTO grupos (nombre, monto_aporte, frecuencia, fecha_inicio, descripcion, categoria, organizador_id, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      d.nombre.trim(),
      d.monto,
      d.frecuencia,
      d.fechaInicio,
      d.descripcion.trim() || null,
      d.categoria,
      organizadorId,
      ahora(),
    );
    id = r.lastInsertRowId;
    if (d.reglas.trim()) await db.runAsync('INSERT INTO reglas (grupo_id, texto, version, creado_en) VALUES (?, ?, 1, ?)', id, d.reglas.trim(), ahora());
  });
  return id;
}

/** Cuántos aportes y entregas tiene el grupo: si ya empezó, no se cambian monto, frecuencia ni inicio. */
export async function actividadGrupo(db: SQLiteDatabase, grupoId: number): Promise<{ aportes: number; entregas: number; rondas: number }> {
  const f = await db.getFirstAsync<{ aportes: number; entregas: number; rondas: number }>(
    `SELECT (SELECT COUNT(*) FROM aportes a JOIN rondas r ON r.id = a.ronda_id WHERE r.grupo_id = ?) AS aportes,
            (SELECT COUNT(*) FROM rondas WHERE grupo_id = ? AND entregada_en IS NOT NULL) AS entregas,
            (SELECT COUNT(*) FROM rondas WHERE grupo_id = ?) AS rondas`,
    grupoId,
    grupoId,
    grupoId,
  );
  return f ?? { aportes: 0, entregas: 0, rondas: 0 };
}

export async function actualizarGrupo(db: SQLiteDatabase, id: number, d: Omit<DatosFormGrupo, 'reglas'>): Promise<void> {
  const actual = await db.getFirstAsync<Grupo>('SELECT * FROM grupos WHERE id = ?', id);
  if (!actual) throw new Error('El pasanaku ya no existe');
  const cambiaCalendario = actual.monto_aporte !== d.monto || actual.frecuencia !== d.frecuencia || actual.fecha_inicio !== d.fechaInicio;
  const act = await actividadGrupo(db, id);
  if (cambiaCalendario && act.aportes + act.entregas > 0) throw new Error('El pasanaku ya tiene aportes: el monto, la frecuencia y la fecha de inicio ya no se pueden cambiar');
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE grupos SET nombre = ?, monto_aporte = ?, frecuencia = ?, fecha_inicio = ?, descripcion = ?, categoria = ? WHERE id = ?',
      d.nombre.trim(),
      d.monto,
      d.frecuencia,
      d.fechaInicio,
      d.descripcion.trim() || null,
      d.categoria,
      id,
    );
    // Sin aportes, las fechas del calendario se recalculan con la nueva frecuencia o inicio.
    if (cambiaCalendario && act.rondas) {
      const rondas = await db.getAllAsync<Ronda>('SELECT * FROM rondas WHERE grupo_id = ? ORDER BY numero', id);
      const fechas = fechasRondas(d.fechaInicio, d.frecuencia, rondas.length);
      for (let i = 0; i < rondas.length; i++) await db.runAsync('UPDATE rondas SET fecha = ? WHERE id = ?', fechas[i], rondas[i].id);
    }
  });
}

export async function borrarGrupo(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM aportes WHERE ronda_id IN (SELECT id FROM rondas WHERE grupo_id = ?)', id);
    await db.runAsync('DELETE FROM rondas WHERE grupo_id = ?', id);
    await db.runAsync('DELETE FROM grupos WHERE id = ?', id);
  });
}

// ---------- Participantes ----------

export type DatosFormParticipante = { nombre: string; telefono: string; cupos: number; nota: string };

/** Con aportes ya no se cambia quién está ni cuántos cupos tiene; sin aportes, el calendario se vuelve a generar. */
async function asegurarSinAportes(db: SQLiteDatabase, grupoId: number): Promise<boolean> {
  const act = await actividadGrupo(db, grupoId);
  if (act.aportes + act.entregas > 0) throw new Error('El pasanaku ya empezó (tiene aportes): no se pueden sumar, quitar ni cambiar cupos');
  return act.rondas > 0;
}

export async function crearParticipante(db: SQLiteDatabase, grupoId: number, d: DatosFormParticipante): Promise<{ id: number; calendarioBorrado: boolean }> {
  const calendarioBorrado = await asegurarSinAportes(db, grupoId);
  let id = 0;
  await db.withTransactionAsync(async () => {
    if (calendarioBorrado) await db.runAsync('DELETE FROM rondas WHERE grupo_id = ?', grupoId);
    const turno = (await db.getFirstAsync<{ n: number }>('SELECT COALESCE(MAX(turno), 0) + 1 AS n FROM participantes WHERE grupo_id = ?', grupoId))?.n ?? 1;
    const r = await db.runAsync(
      'INSERT INTO participantes (grupo_id, nombre, telefono, turno, cupos, token, nota, token_creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      grupoId,
      d.nombre.trim(),
      d.telefono.trim() || null,
      turno,
      d.cupos,
      generarToken(),
      d.nota.trim() || null,
      hoyISO(),
    );
    id = r.lastInsertRowId;
  });
  return { id, calendarioBorrado };
}

export async function actualizarParticipante(db: SQLiteDatabase, id: number, d: DatosFormParticipante): Promise<{ calendarioBorrado: boolean }> {
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ?', id);
  if (!p) throw new Error('El participante ya no existe');
  let calendarioBorrado = false;
  if (p.cupos !== d.cupos) calendarioBorrado = await asegurarSinAportes(db, p.grupo_id);
  await db.withTransactionAsync(async () => {
    if (calendarioBorrado) await db.runAsync('DELETE FROM rondas WHERE grupo_id = ?', p.grupo_id);
    await db.runAsync('UPDATE participantes SET nombre = ?, telefono = ?, cupos = ?, nota = ? WHERE id = ?', d.nombre.trim(), d.telefono.trim() || null, d.cupos, d.nota.trim() || null, id);
  });
  return { calendarioBorrado };
}

export async function borrarParticipante(db: SQLiteDatabase, id: number): Promise<{ calendarioBorrado: boolean }> {
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ?', id);
  if (!p) return { calendarioBorrado: false };
  const calendarioBorrado = await asegurarSinAportes(db, p.grupo_id);
  await db.withTransactionAsync(async () => {
    if (calendarioBorrado) await db.runAsync('DELETE FROM rondas WHERE grupo_id = ?', p.grupo_id);
    await db.runAsync('DELETE FROM participantes WHERE id = ?', id);
  });
  return { calendarioBorrado };
}

/** Crea la cuenta de participante (o vincula una existente) para que vea su pasanaku en solo lectura. */
export async function darAcceso(db: SQLiteDatabase, participanteId: number, d: { usuario: string; clave: string }): Promise<{ ok: true; vinculado: boolean } | { ok: false; campo: 'usuario' | 'clave'; error: string }> {
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ?', participanteId);
  if (!p) return { ok: false, campo: 'usuario', error: 'El participante ya no existe' };
  const eu = validarUsuario(d.usuario);
  if (eu) return { ok: false, campo: 'usuario', error: eu };
  const existente = await buscarUsuario(db, d.usuario);
  if (existente) {
    if (existente.rol !== 'participante') return { ok: false, campo: 'usuario', error: 'Ese usuario es de un organizador. Elige otro' };
    await db.runAsync('UPDATE participantes SET usuario_id = ? WHERE id = ?', existente.id, participanteId);
    return { ok: true, vinculado: true };
  }
  const ec = validarClave(d.clave);
  if (ec) return { ok: false, campo: 'clave', error: ec };
  const id = await crearUsuario(db, { usuario: d.usuario, nombre: p.nombre, rol: 'participante', clave: d.clave, telefono: p.telefono });
  await db.runAsync('UPDATE participantes SET usuario_id = ? WHERE id = ?', id, participanteId);
  return { ok: true, vinculado: false };
}

export async function quitarAcceso(db: SQLiteDatabase, participanteId: number): Promise<void> {
  await db.runAsync('UPDATE participantes SET usuario_id = NULL WHERE id = ?', participanteId);
}

export async function nuevoEnlace(db: SQLiteDatabase, participanteId: number): Promise<string> {
  const token = generarToken();
  await db.runAsync('UPDATE participantes SET token = ?, token_creado = ? WHERE id = ?', token, hoyISO(), participanteId);
  return token;
}

export async function usuarioDeAcceso(db: SQLiteDatabase, usuarioId: number | null): Promise<string | null> {
  if (usuarioId == null) return null;
  return (await db.getFirstAsync<{ usuario: string }>('SELECT usuario FROM usuarios WHERE id = ?', usuarioId))?.usuario ?? null;
}

// Rondas, aportes y reglas; ficha, personas, cobros y vista del participante: en archivos aparte.
export * from './rondas';
export * from './personas';
