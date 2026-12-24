/** Ficha, personas, cobros y vista del participante (HU-04, HU-05). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { hoyISO } from '../lib/format';
import { cuotaDe, enlaceVigente, estadoAporte, puntualidad, vistaMiembro, type EstadoAporte, type Puntualidad, type VistaMiembro } from '../lib/pasanaku';
import { type DatosGrupo, type Participante, aAporte, aRonda, cargarGrupo, deudasDe, listarGrupos, usuarioDeAcceso } from './consultas';
import { reglaVigente, type Regla } from './rondas';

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
