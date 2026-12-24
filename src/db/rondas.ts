/** Calendario, aportes, entrega del pozo y reglas (HU-01, HU-02, HU-03). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { hoyISO } from '../lib/format';
import { cuotaDe, fechasRondas, MENSAJES, numeroComprobante, rondaActual, validarCalendario, validarEntrega, validarIntercambio } from '../lib/pasanaku';
import { type Aporte, type Grupo, type Participante, type Ronda, ahora, cargarGrupo } from './consultas';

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
