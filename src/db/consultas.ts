/** Consultas y escrituras de la base local. Las reglas viven en src/lib/pasanaku.ts. */
import type { SQLiteDatabase } from 'expo-sqlite';

import { hoyISO } from '../lib/format';
import {
  cuotaDe,
  deudas,
  enlaceVigente,
  esFrecuencia,
  estadoAporte,
  fechasRondas,
  generarToken,
  MENSAJES,
  numeroComprobante,
  puntualidad,
  resumenGrupo,
  rondaActual,
  validarCalendario,
  validarEntrega,
  validarIntercambio,
  vistaMiembro,
  type AporteDatos,
  type Deuda,
  type EstadoAporte,
  type Frecuencia,
  type ParticipanteDatos,
  type Puntualidad,
  type Resumen,
  type RondaDatos,
  type VistaMiembro,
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

const aRonda = (r: Ronda): RondaDatos => ({ id: r.id, numero: r.numero, fecha: r.fecha, beneficiarioId: r.beneficiario_id, entregadaEn: r.entregada_en });
const aAporte = (a: Aporte): AporteDatos => ({ rondaId: a.ronda_id, participanteId: a.participante_id, monto: a.monto, fecha: a.fecha });
const aParticipante = (p: Participante): ParticipanteDatos => ({ id: p.id, nombre: p.nombre, cupos: p.cupos });

export function resumenDe(d: DatosGrupo, hoy = hoyISO()): Resumen {
  return resumenGrupo({ monto: d.grupo.monto_aporte, participantes: d.participantes.map(aParticipante), rondas: d.rondas.map(aRonda), aportes: d.aportes.map(aAporte), hoy });
}

export function deudasDe(d: DatosGrupo, hoy = hoyISO()): Deuda[] {
  return deudas({ monto: d.grupo.monto_aporte, participantes: d.participantes.map(aParticipante), rondas: d.rondas.map(aRonda), aportes: d.aportes.map(aAporte), hoy });
}

const ahora = () => new Date().toISOString();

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

// ---------- Calendario (HU-02) ----------

/** Guarda el calendario: una ronda por cupo con su fecha y beneficiario (RP-02). Solo antes del primer aporte. */
export async function guardarCalendario(db: SQLiteDatabase, grupoId: number, beneficiarios: number[]): Promise<void> {
  const d = await cargarGrupo(db, grupoId);
  if (!d) throw new Error('El pasanaku ya no existe');
  if (d.aportes.length || d.rondas.some((r) => r.entregada_en)) throw new Error('El pasanaku ya tiene aportes: para cambiar turnos usa el intercambio');
  const error = validarCalendario(beneficiarios, d.participantes);
  if (error) throw new Error(error);
  const fechas = fechasRondas(d.grupo.fecha_inicio, d.grupo.frecuencia, beneficiarios.length);
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM rondas WHERE grupo_id = ?', grupoId);
    for (let i = 0; i < beneficiarios.length; i++) {
      await db.runAsync('INSERT INTO rondas (grupo_id, numero, beneficiario_id, fecha) VALUES (?, ?, ?, ?)', grupoId, i + 1, beneficiarios[i], fechas[i]);
    }
    // El turno de cada participante es su primera ronda.
    for (const p of d.participantes) {
      const primera = beneficiarios.indexOf(p.id);
      await db.runAsync('UPDATE participantes SET turno = ? WHERE id = ?', primera >= 0 ? primera + 1 : null, p.id);
    }
  });
}

export async function intercambiarTurnos(db: SQLiteDatabase, rondaA: number, rondaB: number): Promise<void> {
  const a = await db.getFirstAsync<Ronda>('SELECT * FROM rondas WHERE id = ?', rondaA);
  const b = await db.getFirstAsync<Ronda>('SELECT * FROM rondas WHERE id = ?', rondaB);
  if (!a || !b || a.grupo_id !== b.grupo_id) throw new Error('Las rondas no son del mismo pasanaku');
  const error = validarIntercambio({ numero: a.numero, entregada: !!a.entregada_en }, { numero: b.numero, entregada: !!b.entregada_en });
  if (error) throw new Error(error);
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE rondas SET beneficiario_id = ? WHERE id = ?', b.beneficiario_id, a.id);
    await db.runAsync('UPDATE rondas SET beneficiario_id = ? WHERE id = ?', a.beneficiario_id, b.id);
  });
}

// ---------- Aportes (HU-03) ----------

export async function registrarAporte(db: SQLiteDatabase, d: { rondaId: number; participanteId: number; fecha: string; metodo: string; nota: string }): Promise<number> {
  const ronda = await db.getFirstAsync<Ronda>('SELECT * FROM rondas WHERE id = ?', d.rondaId);
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ?', d.participanteId);
  if (!ronda || !p || p.grupo_id !== ronda.grupo_id) throw new Error('La ronda o el participante ya no existen');
  const grupo = await db.getFirstAsync<Grupo>('SELECT * FROM grupos WHERE id = ?', ronda.grupo_id);
  const ya = await db.getFirstAsync<{ id: number }>('SELECT id FROM aportes WHERE ronda_id = ? AND participante_id = ?', d.rondaId, d.participanteId);
  if (ya) throw new Error(MENSAJES.RP03);
  let id = 0;
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      'INSERT INTO aportes (ronda_id, participante_id, monto, fecha, pagado, metodo, nota, registrado_en) VALUES (?, ?, ?, ?, 1, ?, ?, ?)',
      d.rondaId,
      d.participanteId,
      cuotaDe(grupo!.monto_aporte, p.cupos),
      d.fecha,
      d.metodo,
      d.nota.trim() || null,
      ahora(),
    );
    id = r.lastInsertRowId;
    await db.runAsync('UPDATE aportes SET comprobante = ? WHERE id = ?', numeroComprobante(ronda.grupo_id, ronda.numero, id), id);
  });
  return id;
}

export async function anularAporte(db: SQLiteDatabase, aporteId: number): Promise<void> {
  const r = await db.getFirstAsync<{ entregada_en: string | null }>('SELECT r.entregada_en FROM aportes a JOIN rondas r ON r.id = a.ronda_id WHERE a.id = ?', aporteId);
  if (!r) return;
  if (r.entregada_en) throw new Error('El pozo de esa ronda ya se entregó: el aporte no se puede anular');
  await db.runAsync('DELETE FROM aportes WHERE id = ?', aporteId);
}

export type DetalleAporte = Aporte & {
  grupo_id: number;
  grupo: string;
  ronda: number;
  fecha_limite: string;
  participante: string;
  telefono: string | null;
  organizador: string;
  entregada_en: string | null;
};

export function obtenerAporte(db: SQLiteDatabase, id: number): Promise<DetalleAporte | null> {
  return db.getFirstAsync<DetalleAporte>(
    `SELECT a.*, g.id AS grupo_id, g.nombre AS grupo, r.numero AS ronda, r.fecha AS fecha_limite, r.entregada_en, p.nombre AS participante, p.telefono,
            COALESCE(u.nombre, 'Organizador') AS organizador
       FROM aportes a JOIN rondas r ON r.id = a.ronda_id JOIN grupos g ON g.id = r.grupo_id
       JOIN participantes p ON p.id = a.participante_id LEFT JOIN usuarios u ON u.id = g.organizador_id
      WHERE a.id = ?`,
    id,
  );
}

/** Entrega el pozo al beneficiario de la ronda (RP-02: nadie recibe más veces que sus cupos). */
export async function entregarPozo(db: SQLiteDatabase, rondaId: number, fecha = hoyISO()): Promise<void> {
  const ronda = await db.getFirstAsync<Ronda>('SELECT * FROM rondas WHERE id = ?', rondaId);
  if (!ronda) throw new Error('La ronda ya no existe');
  const d = await cargarGrupo(db, ronda.grupo_id);
  if (!d) throw new Error('El pasanaku ya no existe');
  const benef = d.participantes.find((p) => p.id === ronda.beneficiario_id);
  const recibidas = d.rondas.filter((r) => r.entregada_en && r.beneficiario_id === ronda.beneficiario_id).length;
  const actual = rondaActual(d.rondas.map((r) => ({ ...r, entregadaEn: r.entregada_en })));
  const error = validarEntrega({ entregada: !!ronda.entregada_en, beneficiarioId: ronda.beneficiario_id, recibidas, cupos: benef?.cupos ?? 1, anteriorSinEntregar: !!actual && actual.id !== ronda.id });
  if (error) throw new Error(error);
  const monto = d.aportes.filter((a) => a.ronda_id === rondaId).reduce((s, a) => s + a.monto, 0);
  await db.runAsync('UPDATE rondas SET entregada_en = ?, monto_entregado = ? WHERE id = ?', fecha, monto, rondaId);
}

// ---------- Reglas (HU-01) ----------

export type Regla = { id: number; grupo_id: number; texto: string; version: number; creado_en: string };
export type EstadoAceptacion = { participanteId: number; nombre: string; version: number | null; fecha: string | null };

export function reglaVigente(db: SQLiteDatabase, grupoId: number): Promise<Regla | null> {
  return db.getFirstAsync<Regla>('SELECT * FROM reglas WHERE grupo_id = ? ORDER BY version DESC LIMIT 1', grupoId);
}

/** Guarda una versión nueva si el texto cambió (RP-01); devuelve la versión vigente. */
export async function guardarReglas(db: SQLiteDatabase, grupoId: number, texto: string): Promise<{ version: number; nueva: boolean }> {
  const actual = await reglaVigente(db, grupoId);
  if (actual && actual.texto.trim() === texto.trim()) return { version: actual.version, nueva: false };
  const version = (actual?.version ?? 0) + 1;
  await db.runAsync('INSERT INTO reglas (grupo_id, texto, version, creado_en) VALUES (?, ?, ?, ?)', grupoId, texto.trim(), version, ahora());
  return { version, nueva: true };
}

/** Última versión aceptada por cada participante del grupo. */
export function aceptacionesGrupo(db: SQLiteDatabase, grupoId: number): Promise<EstadoAceptacion[]> {
  return db.getAllAsync<EstadoAceptacion>(
    `SELECT p.id AS participanteId, p.nombre,
            (SELECT MAX(r.version) FROM aceptaciones a JOIN reglas r ON r.id = a.regla_id WHERE a.participante_id = p.id) AS version,
            (SELECT a.fecha FROM aceptaciones a JOIN reglas r ON r.id = a.regla_id WHERE a.participante_id = p.id ORDER BY r.version DESC LIMIT 1) AS fecha
       FROM participantes p WHERE p.grupo_id = ? ORDER BY COALESCE(p.turno, 999), p.id`,
    grupoId,
  );
}

export async function aceptarReglas(db: SQLiteDatabase, participanteId: number, reglaId: number): Promise<void> {
  await db.runAsync('INSERT OR IGNORE INTO aceptaciones (participante_id, regla_id, fecha) VALUES (?, ?, ?)', participanteId, reglaId, ahora());
}

// ---------- Ficha y personas (HU-04) ----------

export type FilaHistorial = { rondaId: number; numero: number; fechaLimite: string; aporteId: number | null; fechaPago: string | null; monto: number | null; estado: EstadoAporte; esBeneficiario: boolean; entregada: boolean };

export type Ficha = {
  participante: Participante;
  datos: DatosGrupo;
  historial: FilaHistorial[];
  puntualidad: Puntualidad;
  cuota: number;
  deuda: number;
  turnos: number[];
  otros: { grupo: string; grupoId: number; participanteId: number; puntualidad: Puntualidad }[];
  acceso: string | null;
};

function historialDe(d: DatosGrupo, p: Participante, hoy: string): FilaHistorial[] {
  const mios = new Map(d.aportes.filter((a) => a.participante_id === p.id).map((a) => [a.ronda_id, a]));
  return d.rondas.map((r) => {
    const a = mios.get(r.id);
    return {
      rondaId: r.id,
      numero: r.numero,
      fechaLimite: r.fecha,
      aporteId: a?.id ?? null,
      fechaPago: a?.fecha ?? null,
      monto: a?.monto ?? null,
      estado: estadoAporte(a?.fecha, r.fecha, hoy),
      esBeneficiario: r.beneficiario_id === p.id,
      entregada: !!r.entregada_en,
    };
  });
}

const clavePersona = (nombre: string) => nombre.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export async function fichaParticipante(db: SQLiteDatabase, id: number, hoy = hoyISO()): Promise<Ficha | null> {
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ?', id);
  if (!p) return null;
  const datos = await cargarGrupo(db, p.grupo_id);
  if (!datos) return null;
  const historial = historialDe(datos, p, hoy);
  const cuota = cuotaDe(datos.grupo.monto_aporte, p.cupos);
  // La misma persona en otros pasanakus del organizador (por nombre), para decidir si aceptarla otra vez.
  const otros: Ficha['otros'] = [];
  if (datos.grupo.organizador_id != null) {
    for (const g of await listarGrupos(db, datos.grupo.organizador_id)) {
      if (g.grupo.id === datos.grupo.id) continue;
      const igual = g.participantes.find((x) => clavePersona(x.nombre) === clavePersona(p.nombre));
      if (igual) otros.push({ grupo: g.grupo.nombre, grupoId: g.grupo.id, participanteId: igual.id, puntualidad: puntualidad(historialDe(g, igual, hoy), hoy) });
    }
  }
  return {
    participante: p,
    datos,
    historial,
    puntualidad: puntualidad(historial, hoy),
    cuota,
    deuda: historial.filter((h) => h.estado === 'vencido').length * cuota,
    turnos: historial.filter((h) => h.esBeneficiario).map((h) => h.numero),
    otros,
    acceso: await usuarioDeAcceso(db, p.usuario_id),
  };
}

export type Persona = { clave: string; nombre: string; telefono: string | null; grupos: { nombre: string; participanteId: number }[]; puntualidad: Puntualidad; deuda: number };

/** Todas las personas de los pasanakus del organizador, con su puntualidad sumando todos los grupos. */
export async function listarPersonas(db: SQLiteDatabase, organizadorId: number, hoy = hoyISO()): Promise<Persona[]> {
  const mapa = new Map<string, { nombre: string; telefono: string | null; grupos: Persona['grupos']; items: FilaHistorial[]; deuda: number }>();
  for (const g of await listarGrupos(db, organizadorId)) {
    for (const p of g.participantes) {
      const clave = clavePersona(p.nombre);
      const h = historialDe(g, p, hoy);
      const e = mapa.get(clave) ?? { nombre: p.nombre, telefono: p.telefono, grupos: [], items: [], deuda: 0 };
      e.grupos.push({ nombre: g.grupo.nombre, participanteId: p.id });
      e.items.push(...h);
      e.telefono = e.telefono ?? p.telefono;
      e.deuda += h.filter((x) => x.estado === 'vencido').length * cuotaDe(g.grupo.monto_aporte, p.cupos);
      mapa.set(clave, e);
    }
  }
  return [...mapa.entries()]
    .map(([clave, e]) => ({ clave, nombre: e.nombre, telefono: e.telefono, grupos: e.grupos, puntualidad: puntualidad(e.items, hoy), deuda: e.deuda }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ---------- Cobros ----------

export type Cobro = { grupoId: number; grupo: string; participanteId: number; nombre: string; telefono: string | null; rondas: number[]; monto: number; vencido: boolean; rondaId: number | null };

/** Lo que falta cobrar: deudas vencidas y aportes pendientes de la ronda en curso de cada pasanaku. */
export async function listarCobros(db: SQLiteDatabase, organizadorId: number, hoy = hoyISO()): Promise<{ vencidos: Cobro[]; ronda: Cobro[] }> {
  const vencidos: Cobro[] = [];
  const ronda: Cobro[] = [];
  for (const g of await listarGrupos(db, organizadorId)) {
    const tel = new Map(g.participantes.map((p) => [p.id, p.telefono]));
    for (const x of deudasDe(g, hoy)) {
      const primera = g.rondas.find((r) => r.numero === x.rondas[0]);
      vencidos.push({ grupoId: g.grupo.id, grupo: g.grupo.nombre, participanteId: x.participanteId, nombre: x.nombre, telefono: tel.get(x.participanteId) ?? null, rondas: x.rondas, monto: x.monto, vencido: true, rondaId: primera?.id ?? null });
    }
    const actual = g.rondas.find((r) => !r.entregada_en);
    if (actual && actual.fecha >= hoy) {
      const pagaron = new Set(g.aportes.filter((a) => a.ronda_id === actual.id).map((a) => a.participante_id));
      for (const p of g.participantes) {
        if (!pagaron.has(p.id)) ronda.push({ grupoId: g.grupo.id, grupo: g.grupo.nombre, participanteId: p.id, nombre: p.nombre, telefono: p.telefono, rondas: [actual.numero], monto: cuotaDe(g.grupo.monto_aporte, p.cupos), vencido: false, rondaId: actual.id });
      }
    }
  }
  return { vencidos: vencidos.sort((a, b) => b.monto - a.monto), ronda };
}

// ---------- Participante (rol) y enlace (HU-05) ----------

export type MiPasanaku = { participanteId: number; datos: DatosGrupo; vista: VistaMiembro; organizador: string; regla: Regla | null; versionAceptada: number | null };

async function miPasanakuDe(db: SQLiteDatabase, p: Participante, hoy: string): Promise<MiPasanaku | null> {
  const datos = await cargarGrupo(db, p.grupo_id);
  if (!datos) return null;
  const vista = vistaMiembro(
    { monto: datos.grupo.monto_aporte, participantes: datos.participantes.map((x) => ({ id: x.id, nombre: x.nombre, telefono: x.telefono, cupos: x.cupos })), rondas: datos.rondas.map(aRonda), aportes: datos.aportes.map(aAporte), hoy },
    p.id,
  );
  if (!vista) return null;
  const organizador = (await db.getFirstAsync<{ nombre: string }>('SELECT nombre FROM usuarios WHERE id = ?', datos.grupo.organizador_id ?? -1))?.nombre ?? 'Organizador';
  const regla = await reglaVigente(db, datos.grupo.id);
  const aceptada = await db.getFirstAsync<{ v: number | null }>('SELECT MAX(r.version) AS v FROM aceptaciones a JOIN reglas r ON r.id = a.regla_id WHERE a.participante_id = ?', p.id);
  // RP-05: del resto del grupo solo viajan los nombres; los teléfonos se quitan de los datos crudos.
  const datosSinTelefonos: DatosGrupo = { ...datos, participantes: datos.participantes.map((x) => (x.id === p.id ? x : { ...x, telefono: null, token: null })) };
  return { participanteId: p.id, datos: datosSinTelefonos, vista, organizador, regla, versionAceptada: aceptada?.v ?? null };
}

export async function misPasanakus(db: SQLiteDatabase, usuarioId: number, hoy = hoyISO()): Promise<MiPasanaku[]> {
  const filas = await db.getAllAsync<Participante>('SELECT * FROM participantes WHERE usuario_id = ? ORDER BY grupo_id DESC', usuarioId);
  const lista: MiPasanaku[] = [];
  for (const p of filas) {
    const m = await miPasanakuDe(db, p, hoy);
    if (m) lista.push(m);
  }
  return lista;
}

export async function miPasanaku(db: SQLiteDatabase, participanteId: number, usuarioId: number, hoy = hoyISO()): Promise<MiPasanaku | null> {
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE id = ? AND usuario_id = ?', participanteId, usuarioId);
  return p ? miPasanakuDe(db, p, hoy) : null;
}

export async function consultaPorToken(db: SQLiteDatabase, token: string, hoy = hoyISO()): Promise<MiPasanaku | null> {
  if (!/^[a-z2-9]{24}$/.test(token)) return null;
  const p = await db.getFirstAsync<Participante>('SELECT * FROM participantes WHERE token = ?', token);
  // Un enlace vencido ya no muestra datos: el organizador tiene que mandar uno nuevo.
  if (!p || !enlaceVigente(p.token_creado, hoy)) return null;
  return miPasanakuDe(db, p, hoy);
}

export type MiPago = { id: number; comprobante: string | null; grupo: string; ronda: number; monto: number; fecha: string; fecha_limite: string; metodo: string };

export function misPagos(db: SQLiteDatabase, usuarioId: number): Promise<MiPago[]> {
  return db.getAllAsync<MiPago>(
    `SELECT a.id, a.comprobante, g.nombre AS grupo, r.numero AS ronda, a.monto, a.fecha, r.fecha AS fecha_limite, a.metodo
       FROM aportes a JOIN participantes p ON p.id = a.participante_id JOIN rondas r ON r.id = a.ronda_id JOIN grupos g ON g.id = r.grupo_id
      WHERE p.usuario_id = ? ORDER BY a.fecha DESC, a.id DESC`,
    usuarioId,
  );
}

/** El aporte es del participante con esa cuenta (para que un participante solo abra sus comprobantes). */
export async function aporteEsDe(db: SQLiteDatabase, aporteId: number, usuarioId: number): Promise<boolean> {
  const f = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM aportes a JOIN participantes p ON p.id = a.participante_id WHERE a.id = ? AND p.usuario_id = ?', aporteId, usuarioId);
  return (f?.n ?? 0) > 0;
}
