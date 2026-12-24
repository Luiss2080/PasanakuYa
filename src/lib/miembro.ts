/** Vista del participante y enlace de consulta (HU-05, RP-05): sin teléfonos ajenos. */
import { sumarDias } from './fechas';
import { cuotaDe, estadoAporte, redondear, type AporteDatos, type EstadoAporte, type RondaDatos } from './pasanaku';

// ---------- Vista del participante y enlace (HU-05, RP-05) ----------

/** Token aleatorio largo para el enlace de consulta. */
/** Días que dura un enlace de consulta; después hay que mandar uno nuevo. */
export const DIAS_ENLACE = 90;

/** Fecha en que vence un enlace emitido en `creado` (AAAA-MM-DD). */
export const venceEnlace = (creado: string) => sumarDias(creado.slice(0, 10), DIAS_ENLACE);

/** true si el enlace sigue vigente hoy (sin fecha de emisión se considera vigente). */
export const enlaceVigente = (creado: string | null | undefined, hoy: string) => !creado || venceEnlace(creado) >= hoy;

export function generarToken(azar: () => number = Math.random): string {
  const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
  let t = '';
  for (let i = 0; i < 24; i++) t += letras[Math.floor(azar() * letras.length)];
  return t;
}

export type MiembroEntrada = { id: number; nombre: string; telefono: string | null; cupos: number };

export type VistaMiembro = {
  yo: { id: number; nombre: string; telefono: string | null; cupos: number; cuota: number };
  companeros: { id: number; nombre: string; esYo: boolean }[];
  calendario: { numero: number; fecha: string; beneficiario: string; esYo: boolean; entregada: boolean; miEstado: EstadoAporte }[];
  misTurnos: number[];
  debo: number;
  rondasDebo: number[];
  pagado: number;
};

/**
 * Datos que ve un participante (en su cuenta o por enlace): su estado completo y del resto solo el
 * nombre. RP-05: nunca se incluyen teléfonos ajenos.
 */
export function vistaMiembro(d: { monto: number; participantes: MiembroEntrada[]; rondas: RondaDatos[]; aportes: AporteDatos[]; hoy: string }, participanteId: number): VistaMiembro | null {
  const yo = d.participantes.find((p) => p.id === participanteId);
  if (!yo) return null;
  const nombres = new Map(d.participantes.map((p) => [p.id, p.nombre]));
  const mios = new Map(d.aportes.filter((a) => a.participanteId === yo.id).map((a) => [a.rondaId, a]));
  const calendario = [...d.rondas]
    .sort((a, b) => a.numero - b.numero)
    .map((r) => ({
      numero: r.numero,
      fecha: r.fecha,
      beneficiario: r.beneficiarioId != null ? (nombres.get(r.beneficiarioId) ?? '—') : 'Sin asignar',
      esYo: r.beneficiarioId === yo.id,
      entregada: !!r.entregadaEn,
      miEstado: estadoAporte(mios.get(r.id)?.fecha, r.fecha, d.hoy),
    }));
  const cuota = cuotaDe(d.monto, yo.cupos);
  const rondasDebo = calendario.filter((c) => c.miEstado === 'vencido').map((c) => c.numero);
  return {
    yo: { id: yo.id, nombre: yo.nombre, telefono: yo.telefono, cupos: yo.cupos, cuota },
    companeros: d.participantes.map((p) => ({ id: p.id, nombre: p.nombre, esYo: p.id === yo.id })),
    calendario,
    misTurnos: calendario.filter((c) => c.esYo).map((c) => c.numero),
    debo: redondear(rondasDebo.length * cuota),
    rondasDebo,
    pagado: redondear([...mios.values()].reduce((s, a) => s + a.monto, 0)),
  };
}
