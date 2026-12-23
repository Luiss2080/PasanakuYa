/**
 * Reglas y cálculos del pasanaku (sin base de datos, para poder probarlos).
 *
 * Un pasanaku tiene N cupos (cada participante tiene 1 o más). Hay una ronda por cupo: en cada ronda
 * todos aportan su cuota (monto × cupos) y uno se lleva el pozo (monto × total de cupos).
 */
import { esFechaValida, sumarDias, sumarMeses } from './fechas';
import { formatearMonto } from './format';

export type Frecuencia = 'semanal' | 'quincenal' | 'mensual';

export const FRECUENCIAS: { valor: Frecuencia; texto: string; cada: string }[] = [
  { valor: 'semanal', texto: 'Semanal', cada: 'cada semana' },
  { valor: 'quincenal', texto: 'Quincenal', cada: 'cada 15 días' },
  { valor: 'mensual', texto: 'Mensual', cada: 'cada mes' },
];

export const esFrecuencia = (v: string): v is Frecuencia => FRECUENCIAS.some((f) => f.valor === v);
export const textoFrecuencia = (v: string) => FRECUENCIAS.find((f) => f.valor === v)?.texto ?? v;

export const METODOS = [
  { valor: 'efectivo', texto: 'Efectivo', icono: 'cash-outline' },
  { valor: 'qr', texto: 'QR', icono: 'qr-code-outline' },
  { valor: 'transferencia', texto: 'Transferencia', icono: 'swap-horizontal-outline' },
] as const;
export type Metodo = (typeof METODOS)[number]['valor'];
export const textoMetodo = (v: string) => METODOS.find((m) => m.valor === v)?.texto ?? 'Efectivo';

/** Mensajes de las reglas de la propuesta (SPEC §12). */
export const MENSAJES = {
  RP01: 'Si cambian las reglas se vuelve a pedir aceptación.',
  RP02: 'Nadie recibe dos veces con un solo cupo.',
  RP03: 'No se registra dos veces el mismo aporte.',
  RP04: 'Un aporte del día límite cuenta a tiempo.',
  RP05: 'El enlace no muestra teléfonos ajenos.',
} as const;

export const redondear = (n: number) => Math.round(n * 100) / 100;

// ---------- Fechas y montos ----------

/** Fecha límite de la ronda `indice` (0 = primera ronda, el día de inicio). */
export function fechaRonda(inicio: string, frecuencia: Frecuencia, indice: number): string {
  if (frecuencia === 'mensual') return sumarMeses(inicio, indice);
  return sumarDias(inicio, indice * (frecuencia === 'semanal' ? 7 : 15));
}

export function fechasRondas(inicio: string, frecuencia: Frecuencia, cantidad: number): string[] {
  return Array.from({ length: cantidad }, (_, i) => fechaRonda(inicio, frecuencia, i));
}

export const totalCupos = (participantes: { cupos: number }[]) => participantes.reduce((s, p) => s + Math.max(1, p.cupos), 0);
export const pozoRonda = (monto: number, cupos: number) => redondear(monto * cupos);
export const cuotaDe = (monto: number, cupos: number) => redondear(monto * Math.max(1, cupos));

// ---------- Calendario (HU-02, RP-02) ----------

type ConCupos = { id: number; cupos: number; turno?: number | null };

/** Orden de la lista: por turno elegido (los sin turno al final) y cada cupo seguido. */
export function ordenCupos(participantes: ConCupos[]): number[] {
  const ordenados = [...participantes].sort((a, b) => (a.turno ?? 1e9) - (b.turno ?? 1e9) || a.id - b.id);
  return ordenados.flatMap((p) => Array.from({ length: Math.max(1, p.cupos) }, () => p.id));
}

/** Sorteo: mezcla los cupos (Fisher–Yates) con la fuente de azar indicada. */
export function sortearCupos(cupos: number[], azar: () => number = Math.random): number[] {
  const lista = [...cupos];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/** Verifica que cada participante reciba exactamente tantas veces como cupos tiene (RP-02). */
export function validarCalendario(beneficiarios: number[], participantes: ConCupos[]): string | null {
  if (!participantes.length) return 'Agrega participantes antes de generar el calendario';
  if (participantes.length < 2) return 'Un pasanaku necesita al menos 2 participantes';
  const cupos = new Map(participantes.map((p) => [p.id, Math.max(1, p.cupos)]));
  const veces = new Map<number, number>();
  for (const id of beneficiarios) {
    if (!cupos.has(id)) return 'Hay un turno para alguien que ya no está en el grupo';
    veces.set(id, (veces.get(id) ?? 0) + 1);
    if (veces.get(id)! > cupos.get(id)!) return MENSAJES.RP02;
  }
  for (const [id, n] of cupos) if ((veces.get(id) ?? 0) < n) return 'Cada cupo necesita su turno: falta asignar a alguien';
  return null;
}

/** Intercambia los beneficiarios de dos rondas que todavía no se entregaron. */
export function validarIntercambio(a: { numero: number; entregada: boolean }, b: { numero: number; entregada: boolean }): string | null {
  if (a.numero === b.numero) return 'Elige dos rondas distintas';
  if (a.entregada || b.entregada) return 'Una ronda ya entregada no se puede cambiar';
  return null;
}

// ---------- Aportes (HU-03, RP-03, RP-04) ----------

export type EstadoAporte = 'a_tiempo' | 'atrasado' | 'pendiente' | 'vencido';

/** RP-04: un aporte hecho el mismo día límite cuenta a tiempo. */
export const esPuntual = (fechaPago: string, fechaLimite: string) => fechaPago.slice(0, 10) <= fechaLimite.slice(0, 10);

/** Estado de un aporte: pagado (a tiempo o atrasado) o sin pagar (pendiente si no venció, vencido si sí). */
export function estadoAporte(fechaPago: string | null | undefined, fechaLimite: string, hoy: string): EstadoAporte {
  if (fechaPago) return esPuntual(fechaPago, fechaLimite) ? 'a_tiempo' : 'atrasado';
  return hoy > fechaLimite ? 'vencido' : 'pendiente';
}

export const ESTADOS_APORTE: Record<EstadoAporte, { texto: string; tono: 'exito' | 'aviso' | 'peligro' | 'neutro' }> = {
  a_tiempo: { texto: 'A tiempo', tono: 'exito' },
  atrasado: { texto: 'Pagó tarde', tono: 'aviso' },
  pendiente: { texto: 'Pendiente', tono: 'neutro' },
  vencido: { texto: 'Debe', tono: 'peligro' },
};

export function validarAporte(d: { yaExiste: boolean; fecha: string; hoy: string; inicio?: string }): string | null {
  if (d.yaExiste) return MENSAJES.RP03;
  if (!d.fecha) return 'Completa este campo';
  if (!esFechaValida(d.fecha)) return 'Usa una fecha como 2026-12-31';
  if (d.fecha > d.hoy) return 'La fecha del aporte no puede ser futura';
  if (d.inicio && d.fecha < sumarDias(d.inicio, -31)) return 'La fecha es muy anterior al inicio del pasanaku';
  return null;
}

// ---------- Resumen del grupo ----------

export type RondaDatos = { id: number; numero: number; fecha: string; beneficiarioId: number | null; entregadaEn: string | null };
export type ParticipanteDatos = { id: number; nombre: string; cupos: number };
export type AporteDatos = { rondaId: number; participanteId: number; monto: number; fecha: string };

export type EstadoGrupo = 'por_iniciar' | 'en_curso' | 'terminado';
export const ESTADOS_GRUPO: Record<EstadoGrupo, { texto: string; tono: 'marca' | 'exito' | 'neutro' }> = {
  por_iniciar: { texto: 'Por iniciar', tono: 'neutro' },
  en_curso: { texto: 'En curso', tono: 'marca' },
  terminado: { texto: 'Terminado', tono: 'exito' },
};

export function estadoGrupo(rondas: number, entregadas: number): EstadoGrupo {
  if (!rondas) return 'por_iniciar';
  return entregadas >= rondas ? 'terminado' : 'en_curso';
}

/** Primera ronda que todavía no se entregó (la «ronda actual»). */
export function rondaActual<R extends { numero: number; entregadaEn: string | null }>(rondas: R[]): R | null {
  return [...rondas].sort((a, b) => a.numero - b.numero).find((r) => !r.entregadaEn) ?? null;
}

export type Deuda = { participanteId: number; nombre: string; rondas: number[]; monto: number };

/** Lo que cada participante debe de rondas cuya fecha límite ya pasó (morosos). */
export function deudas(d: { monto: number; participantes: ParticipanteDatos[]; rondas: RondaDatos[]; aportes: AporteDatos[]; hoy: string }): Deuda[] {
  const pagados = new Set(d.aportes.map((a) => `${a.rondaId}:${a.participanteId}`));
  const vencidas = d.rondas.filter((r) => d.hoy > r.fecha).sort((a, b) => a.numero - b.numero);
  const lista: Deuda[] = [];
  for (const p of d.participantes) {
    const rondas = vencidas.filter((r) => !pagados.has(`${r.id}:${p.id}`)).map((r) => r.numero);
    if (rondas.length) lista.push({ participanteId: p.id, nombre: p.nombre, rondas, monto: redondear(rondas.length * cuotaDe(d.monto, p.cupos)) });
  }
  return lista.sort((a, b) => b.monto - a.monto || a.nombre.localeCompare(b.nombre));
}

export type Resumen = {
  cupos: number;
  pozo: number;
  rondas: number;
  entregadas: number;
  progreso: number;
  estado: EstadoGrupo;
  actual: RondaDatos | null;
  recaudadoActual: number;
  faltaActual: number;
  pagaronActual: number;
  deudaVencida: number;
  morosos: number;
  recaudadoTotal: number;
};

export function resumenGrupo(d: { monto: number; participantes: ParticipanteDatos[]; rondas: RondaDatos[]; aportes: AporteDatos[]; hoy: string }): Resumen {
  const cupos = totalCupos(d.participantes);
  const pozo = pozoRonda(d.monto, cupos);
  const entregadas = d.rondas.filter((r) => r.entregadaEn).length;
  const actual = rondaActual(d.rondas);
  const deActual = actual ? d.aportes.filter((a) => a.rondaId === actual.id) : [];
  const recaudadoActual = redondear(deActual.reduce((s, a) => s + a.monto, 0));
  const lista = deudas(d);
  return {
    cupos,
    pozo,
    rondas: d.rondas.length,
    entregadas,
    progreso: d.rondas.length ? entregadas / d.rondas.length : 0,
    estado: estadoGrupo(d.rondas.length, entregadas),
    actual,
    recaudadoActual,
    faltaActual: actual ? redondear(Math.max(0, pozo - recaudadoActual)) : 0,
    pagaronActual: new Set(deActual.map((a) => a.participanteId)).size,
    deudaVencida: redondear(lista.reduce((s, x) => s + x.monto, 0)),
    morosos: lista.length,
    recaudadoTotal: redondear(d.aportes.reduce((s, a) => s + a.monto, 0)),
  };
}

// ---------- Entrega del pozo (RP-02) ----------

/** Impide entregar el pozo a quien ya recibió todas las veces que le corresponden. */
export function validarEntrega(d: { entregada: boolean; beneficiarioId: number | null; recibidas: number; cupos: number; anteriorSinEntregar: boolean }): string | null {
  if (d.entregada) return 'Este pozo ya se entregó';
  if (d.beneficiarioId == null) return 'La ronda no tiene beneficiario: genera el calendario';
  if (d.anteriorSinEntregar) return 'Primero entrega el pozo de la ronda anterior';
  if (d.recibidas >= Math.max(1, d.cupos)) return MENSAJES.RP02;
  return null;
}

// ---------- Puntualidad (HU-04) ----------

export type Puntualidad = {
  aTiempo: number;
  atrasados: number;
  vencidos: number;
  pendientes: number;
  porcentaje: number | null;
  calificacion: string;
  tono: 'exito' | 'marca' | 'aviso' | 'peligro' | 'neutro';
};

export function puntualidad(items: { fechaLimite: string; fechaPago: string | null }[], hoy: string): Puntualidad {
  const conteo = { a_tiempo: 0, atrasado: 0, vencido: 0, pendiente: 0 };
  for (const i of items) conteo[estadoAporte(i.fechaPago, i.fechaLimite, hoy)]++;
  const evaluados = conteo.a_tiempo + conteo.atrasado + conteo.vencido;
  const porcentaje = evaluados ? Math.round((conteo.a_tiempo / evaluados) * 100) : null;
  const [calificacion, tono]: [string, Puntualidad['tono']] =
    porcentaje == null ? ['Sin historial', 'neutro'] : porcentaje >= 95 ? ['Excelente', 'exito'] : porcentaje >= 80 ? ['Buena', 'marca'] : porcentaje >= 60 ? ['Regular', 'aviso'] : ['Riesgosa', 'peligro'];
  return { aTiempo: conteo.a_tiempo, atrasados: conteo.atrasado, vencidos: conteo.vencido, pendientes: conteo.pendiente, porcentaje, calificacion, tono };
}

// ---------- Reglas (HU-01, RP-01) ----------

export const REGLAS_SUGERIDAS = [
  'El aporte se paga hasta el día de la ronda; el mismo día cuenta a tiempo.',
  'El pozo se entrega el día de la ronda, solo cuando todos aportaron.',
  'Quien ya recibió el pozo sigue aportando hasta la última ronda.',
  'Los cambios de turno se acuerdan entre los dos participantes y se avisan al organizador.',
  'Si alguien se atrasa dos rondas, el grupo decide si sigue en el próximo pasanaku.',
].join('\n');

export function validarReglas(texto: string): string | null {
  const limpio = texto.trim();
  if (!limpio) return 'Completa este campo';
  if (limpio.length < 20) return 'Escribe las reglas con un poco más de detalle (al menos 20 caracteres)';
  return null;
}

/** Versión que corresponde al guardar: la misma si el texto no cambió, la siguiente si cambió (RP-01). */
export function siguienteVersion(actual: { version: number; texto: string } | null, textoNuevo: string): number | null {
  if (!actual) return 1;
  return actual.texto.trim() === textoNuevo.trim() ? null : actual.version + 1;
}

/** true si el participante tiene que aceptar las reglas vigentes. */
export const necesitaAceptar = (vigente: number | null, aceptada: number | null) => vigente != null && (aceptada ?? 0) < vigente;

// ---------- Teléfonos y WhatsApp ----------

/** Deja solo dígitos y agrega el 591 de Bolivia a los celulares de 8 dígitos. */
export function normalizarTelefono(telefono: string | null | undefined): string | null {
  const digitos = (telefono ?? '').replace(/\D/g, '');
  if (!digitos) return null;
  if (digitos.length === 8 && /^[67]/.test(digitos)) return `591${digitos}`;
  return digitos;
}

export function validarTelefono(telefono: string): string | null {
  const t = telefono.trim();
  if (!t) return null;
  const digitos = t.replace(/[\s()+-]/g, '');
  if (!/^\d+$/.test(digitos)) return 'Usa solo números, espacios o el signo +';
  if (/^[67]\d{7}$/.test(digitos) || /^591[67]\d{7}$/.test(digitos)) return null;
  return 'Escribe un celular de 8 dígitos (por ejemplo 71234567)';
}

export function enlaceWhatsapp(telefono: string | null | undefined, texto: string): string {
  const numero = normalizarTelefono(telefono);
  return `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(texto)}`;
}

/** Oculta el teléfono: 71234567 -> 7123••67. */
export function ocultarTelefono(telefono: string | null | undefined): string {
  const t = (telefono ?? '').replace(/\D/g, '');
  if (t.length < 6) return '••••';
  return `${t.slice(0, 4)}••${t.slice(-2)}`;
}

// ---------- Comprobantes y mensajes ----------

const rellenar = (n: number, largo: number) => String(n).padStart(largo, '0');

export function numeroComprobante(grupoId: number, ronda: number, aporteId: number): string {
  return `PK-${rellenar(grupoId, 3)}-${rellenar(ronda, 2)}-${rellenar(aporteId, 5)}`;
}

export function textoComprobante(c: { numero: string; grupo: string; ronda: number; participante: string; monto: number; fecha: string; metodo: string; aTiempo: boolean; organizador: string }): string {
  return [
    `Comprobante ${c.numero}`,
    `Pasanaku: ${c.grupo}`,
    `Ronda ${c.ronda} · ${c.participante}`,
    `Aporte: ${formatearMonto(c.monto)} (${textoMetodo(c.metodo)})`,
    `Fecha: ${c.fecha.split('-').reverse().join('/')} · ${c.aTiempo ? 'a tiempo' : 'fuera de fecha'}`,
    `Recibió: ${c.organizador}`,
    '— Enviado con PasanakuYa',
  ].join('\n');
}

export function textoRecordatorio(d: { nombre: string; grupo: string; rondas: number[]; monto: number }): string {
  const rondas = d.rondas.length === 1 ? `la ronda ${d.rondas[0]}` : `las rondas ${d.rondas.join(', ')}`;
  return `Hola ${d.nombre.split(' ')[0]}, te recordamos que del pasanaku «${d.grupo}» quedó pendiente ${rondas}: ${formatearMonto(d.monto)}. ¡Gracias por ponerte al día!`;
}

export function textoResumen(d: { grupo: string; monto: number; frecuencia: string; resumen: Resumen; proximas: { numero: number; fecha: string; nombre: string }[] }): string {
  const r = d.resumen;
  const lineas = [
    `Pasanaku «${d.grupo}»`,
    `Aporte ${formatearMonto(d.monto)} ${textoFrecuencia(d.frecuencia).toLowerCase()} · Pozo ${formatearMonto(r.pozo)}`,
    `Avance: ${r.entregadas} de ${r.rondas} rondas entregadas`,
  ];
  if (r.actual) lineas.push(`Ronda actual: ${r.actual.numero} · recaudado ${formatearMonto(r.recaudadoActual)} de ${formatearMonto(r.pozo)}`);
  if (d.proximas.length) {
    lineas.push('', 'Próximos turnos:');
    for (const p of d.proximas) lineas.push(`• Ronda ${p.numero} (${p.fecha.split('-').reverse().join('/')}): ${p.nombre}`);
  }
  lineas.push('', r.morosos ? `Hay ${r.morosos} ${r.morosos === 1 ? 'persona' : 'personas'} con aportes pendientes.` : '¡Todos al día!');
  return lineas.join('\n');
}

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

// ---------- Formulario del grupo ----------

export type ErroresGrupo = Partial<Record<'nombre' | 'monto' | 'fechaInicio' | 'reglas', string>>;

export function validarGrupo(d: { nombre: string; monto: string; fechaInicio: string; reglas?: string }): { errores: ErroresGrupo; monto: number } {
  const errores: ErroresGrupo = {};
  const nombre = d.nombre.trim();
  if (!nombre) errores.nombre = 'Completa este campo';
  else if (nombre.length > 60) errores.nombre = 'Usa como máximo 60 caracteres';
  const monto = Number(d.monto.replace(/\./g, '').replace(',', '.'));
  if (!d.monto.trim()) errores.monto = 'Completa este campo';
  else if (!Number.isFinite(monto) || monto <= 0) errores.monto = 'Escribe un monto mayor a cero';
  else if (monto > 100000) errores.monto = 'El aporte parece demasiado alto';
  if (!d.fechaInicio.trim()) errores.fechaInicio = 'Completa este campo';
  else if (!esFechaValida(d.fechaInicio.trim())) errores.fechaInicio = 'Usa una fecha como 2026-12-31';
  if (d.reglas !== undefined && d.reglas.trim()) {
    const e = validarReglas(d.reglas);
    if (e) errores.reglas = e;
  }
  return { errores, monto: redondear(monto) };
}

export type ErroresParticipante = Partial<Record<'nombre' | 'telefono' | 'cupos', string>>;

export function validarParticipante(d: { nombre: string; telefono: string; cupos: number; nombresUsados: string[] }): ErroresParticipante {
  const errores: ErroresParticipante = {};
  const nombre = d.nombre.trim();
  if (!nombre) errores.nombre = 'Completa este campo';
  else if (nombre.length > 50) errores.nombre = 'Usa como máximo 50 caracteres';
  else if (d.nombresUsados.some((n) => n.trim().toLowerCase() === nombre.toLowerCase())) errores.nombre = 'Ya hay alguien con ese nombre en el grupo: agrega el apellido';
  const tel = validarTelefono(d.telefono);
  if (tel) errores.telefono = tel;
  if (!Number.isInteger(d.cupos) || d.cupos < 1 || d.cupos > 3) errores.cupos = 'Elige entre 1 y 3 cupos';
  return errores;
}
