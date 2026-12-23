/** Centro de ayuda: preguntas frecuentes del pasanaku y reclamos al organizador con su estado. */

export type Pregunta = { id: string; icono: string; pregunta: string; respuesta: string; rol?: 'organizador' | 'participante' };

export const PREGUNTAS: Pregunta[] = [
  {
    id: 'que-es',
    icono: 'help-circle',
    pregunta: '¿Qué es un pasanaku?',
    respuesta: 'Es un ahorro en grupo: cada ronda todos ponen la misma cuota y uno, por turno, se lleva el pozo completo. Al final todos recibieron lo mismo que pusieron, sin intereses.',
  },
  {
    id: 'turnos',
    icono: 'shuffle',
    pregunta: '¿Cómo se deciden los turnos?',
    respuesta: 'El organizador arma el calendario por sorteo o a mano. Quien tiene dos cupos cobra dos veces y pone doble cuota en cada ronda. Los turnos se pueden intercambiar mientras la ronda no se haya entregado.',
  },
  {
    id: 'aporte',
    icono: 'cash',
    pregunta: '¿Cómo registro un aporte?',
    respuesta: 'Entra a la ronda, toca a la persona y elige «Registrar aporte» con la fecha y el método (efectivo, QR o transferencia). Se genera un comprobante que puedes mandar por WhatsApp.',
    rol: 'organizador',
  },
  {
    id: 'atraso',
    icono: 'time',
    pregunta: '¿Qué pasa si pago tarde?',
    respuesta: 'El aporte queda marcado «con atraso» y baja tu puntualidad. Si la fecha límite pasó y no pagaste, figura como vencido hasta que el organizador registre el pago.',
  },
  {
    id: 'pozo',
    icono: 'gift',
    pregunta: '¿Cuándo recibo el pozo?',
    respuesta: 'En la ronda de tu turno, cuando el organizador marca la entrega. En el inicio ves la fecha de tu próximo pozo y te avisamos unos días antes.',
  },
  {
    id: 'datos',
    icono: 'shield-checkmark',
    pregunta: '¿Dónde se guardan mis datos?',
    respuesta: 'Solo en este teléfono, sin internet. El organizador puede guardar un respaldo en un archivo y restaurarlo. Los demás participantes ven tu nombre, nunca tu celular.',
  },
  {
    id: 'reclamo',
    icono: 'chatbubbles',
    pregunta: '¿Y si un pago no figura?',
    respuesta: 'Manda un reclamo desde esta pantalla: le llega al organizador del pasanaku, que lo revisa y te responde. Puedes seguir su estado acá mismo.',
  },
];

/** Preguntas que ve cada rol. */
export const preguntasPara = (rol: 'organizador' | 'participante') => PREGUNTAS.filter((p) => !p.rol || p.rol === rol);

export const TEMAS_RECLAMO = [
  { valor: 'pago', texto: 'Un pago no figura', icono: 'receipt' },
  { valor: 'monto', texto: 'El monto está mal', icono: 'calculator' },
  { valor: 'turno', texto: 'Mi turno', icono: 'calendar' },
  { valor: 'otro', texto: 'Otro tema', icono: 'ellipsis-horizontal-circle' },
] as const;

export type TemaReclamo = (typeof TEMAS_RECLAMO)[number]['valor'];
export const textoTema = (v: string) => TEMAS_RECLAMO.find((t) => t.valor === v)?.texto ?? 'Otro tema';

export type EstadoReclamo = 'abierto' | 'en_revision' | 'resuelto';

export const ESTADOS_RECLAMO: Record<EstadoReclamo, { texto: string; tono: 'aviso' | 'marca' | 'exito'; icono: string; paso: number }> = {
  abierto: { texto: 'Enviado', tono: 'aviso', icono: 'paper-plane', paso: 0 },
  en_revision: { texto: 'En revisión', tono: 'marca', icono: 'eye', paso: 1 },
  resuelto: { texto: 'Resuelto', tono: 'exito', icono: 'checkmark-circle', paso: 2 },
};

export const esEstadoReclamo = (v: string): v is EstadoReclamo => v in ESTADOS_RECLAMO;

export const DETALLE_MIN = 10;
export const DETALLE_MAX = 500;

export function validarReclamo(d: { participanteId: number | null; tema: string; detalle: string }): Partial<Record<'pasanaku' | 'tema' | 'detalle', string>> {
  const e: Partial<Record<'pasanaku' | 'tema' | 'detalle', string>> = {};
  if (d.participanteId == null) e.pasanaku = 'Elige el pasanaku';
  if (!TEMAS_RECLAMO.some((t) => t.valor === d.tema)) e.tema = 'Elige un tema';
  const largo = d.detalle.trim().length;
  if (largo < DETALLE_MIN) e.detalle = `Cuenta qué pasó (al menos ${DETALLE_MIN} caracteres)`;
  else if (largo > DETALLE_MAX) e.detalle = `Máximo ${DETALLE_MAX} caracteres`;
  return e;
}

/** El organizador solo avanza el estado: abierto → en revisión → resuelto. Resolver pide una respuesta. */
export function validarCambioEstado(actual: EstadoReclamo, nuevo: EstadoReclamo, respuesta: string): string | null {
  if (ESTADOS_RECLAMO[nuevo].paso <= ESTADOS_RECLAMO[actual].paso) return 'El reclamo ya está en ese estado';
  if (nuevo === 'resuelto' && respuesta.trim().length < 3) return 'Escribe la respuesta para el participante';
  return null;
}
