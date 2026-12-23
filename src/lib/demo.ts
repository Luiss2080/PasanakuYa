/** Cuentas y datos de demostración (ficticios, sin marcas reales). */
import type { Ionicons } from '@expo/vector-icons';

import type { Frecuencia } from './pasanaku';
import type { Rol } from './roles';

export type CuentaDemoDatos = {
  usuario: string;
  clave: string;
  nombre: string;
  rol: Rol;
  telefono: string | null;
  /** Texto corto del chip de acceso rápido. */
  etiqueta: string;
  detalle: string;
  icono: keyof typeof Ionicons.glyphMap;
};

export const CLAVE_DEMO = 'pasanaku26';

export const CUENTAS_DEMO: CuentaDemoDatos[] = [
  { usuario: 'carmen', clave: CLAVE_DEMO, nombre: 'Carmen Quispe', rol: 'organizador', telefono: '71520011', etiqueta: 'Carmen', detalle: 'Organizadora', icono: 'briefcase' },
  { usuario: 'jorge', clave: CLAVE_DEMO, nombre: 'Jorge Mamani', rol: 'participante', telefono: '72230145', etiqueta: 'Jorge', detalle: 'Participante', icono: 'person' },
  { usuario: 'elena', clave: CLAVE_DEMO, nombre: 'Elena Vargas', rol: 'organizador', telefono: null, etiqueta: 'Elena', detalle: 'Sin datos', icono: 'sparkles' },
];

export type ParticipanteDemo = { nombre: string; telefono: string | null; cupos?: number; cuenta?: string };

export type GrupoDemo = {
  nombre: string;
  categoria: string;
  monto: number;
  frecuencia: Frecuencia;
  /** Días desde hoy hasta la primera ronda (negativo = ya empezó). Mensual: meses. */
  desfase: number;
  descripcion: string;
  participantes: ParticipanteDemo[];
  /** Rondas entregadas desde la primera. */
  entregadas: number;
  /** null = sin calendario (por iniciar). */
  conCalendario: boolean;
  /** Aportes que faltan: [índice del participante, número de ronda]. */
  faltan: [number, number][];
  /** Aportes pagados tarde: [índice, ronda, días de atraso]. */
  tarde: [number, number, number][];
  /** En la ronda en curso pagaron estos índices. */
  pagaronActual: number[];
  reglas: string[];
  /** Participantes que aceptaron cada versión: [índice, versión]. */
  aceptaron: [number, number][];
};

export const GRUPOS_DEMO: GrupoDemo[] = [
  {
    nombre: 'Feria del Sábado',
    categoria: 'feria',
    monto: 200,
    frecuencia: 'semanal',
    desfase: -35,
    descripcion: 'Comerciantes de la fila de abarrotes. Se cobra el sábado en el puesto de Carmen.',
    participantes: [
      { nombre: 'Jorge Mamani', telefono: '72230145', cuenta: 'jorge' },
      { nombre: 'Rosa Condori', telefono: '71122334' },
      { nombre: 'Wilmer Choque', telefono: '76543210', cupos: 2 },
      { nombre: 'Lidia Apaza', telefono: '70011223' },
      { nombre: 'Marcelo Flores', telefono: '73344556' },
      { nombre: 'Teresa Huanca', telefono: null },
      { nombre: 'Ramiro Ticona', telefono: '74455667' },
      { nombre: 'Sonia Limachi', telefono: '75566778' },
    ],
    entregadas: 5,
    conCalendario: true,
    faltan: [
      [1, 4],
      [1, 5],
      [2, 5],
    ],
    tarde: [
      [1, 2, 3],
      [1, 3, 2],
      [2, 3, 1],
      [6, 4, 2],
    ],
    pagaronActual: [0, 3, 4, 7],
    reglas: [
      'El aporte de Bs 200 se paga hasta el sábado de cada ronda.\nEl pozo se entrega el mismo sábado en el puesto.\nQuien recibe sigue aportando hasta el final.',
      'El aporte de Bs 200 se paga hasta el sábado de cada ronda; el mismo día cuenta a tiempo.\nEl pozo se entrega el mismo sábado en el puesto, delante de dos testigos.\nQuien recibe sigue aportando hasta el final.\nLos cambios de turno se avisan con una semana de anticipación.',
    ],
    aceptaron: [
      [0, 1],
      [1, 1],
      [2, 2],
      [3, 2],
      [4, 2],
      [5, 1],
      [6, 2],
      [7, 2],
    ],
  },
  {
    nombre: 'Mamás del 5.º B',
    categoria: 'colegio',
    monto: 300,
    frecuencia: 'mensual',
    desfase: -2,
    descripcion: 'Padres de familia del curso. El aporte se deja en la reunión de cada mes.',
    participantes: [
      { nombre: 'Patricia Rojas', telefono: '71900112' },
      { nombre: 'Jorge Mamani', telefono: '72230145', cuenta: 'jorge' },
      { nombre: 'Verónica Salazar', telefono: '72001234' },
      { nombre: 'Gabriela Torrez', telefono: '76667788' },
      { nombre: 'Hugo Calle', telefono: '77788899' },
      { nombre: 'Nancy Poma', telefono: '78899001' },
    ],
    entregadas: 2,
    conCalendario: true,
    faltan: [[1, 2]],
    tarde: [[4, 1, 4]],
    pagaronActual: [0, 2, 3],
    reglas: ['El aporte de Bs 300 se deja en la reunión mensual del curso o por QR hasta ese día.\nEl pozo se entrega al terminar la reunión.\nSi alguien se atrasa dos meses, el grupo decide si sigue.'],
    aceptaron: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
  },
  {
    nombre: 'Ahorro Familia Quispe',
    categoria: 'familia',
    monto: 500,
    frecuencia: 'quincenal',
    desfase: 10,
    descripcion: 'Primos y tíos para el anticresado de la casa. Empieza a fin de mes.',
    participantes: [
      { nombre: 'Carmen Quispe', telefono: '71520011' },
      { nombre: 'Luis Quispe', telefono: '70123987' },
      { nombre: 'Martha Quispe', telefono: '71239874' },
      { nombre: 'Daniel Quispe', telefono: null },
      { nombre: 'Rosa Condori', telefono: '71122334' },
    ],
    entregadas: 0,
    conCalendario: false,
    faltan: [],
    tarde: [],
    pagaronActual: [],
    reglas: ['Aporte de Bs 500 cada 15 días por transferencia o en efectivo.\nEl orden de los turnos se sortea delante de todos.\nNadie cobra dos veces.'],
    aceptaron: [
      [0, 1],
      [1, 1],
    ],
  },
  {
    nombre: 'Vecinos de Villa Esperanza',
    categoria: 'barrio',
    monto: 150,
    frecuencia: 'mensual',
    desfase: -6,
    descripcion: 'Pasanaku del barrio ya terminado: sirve para ver quién fue puntual.',
    participantes: [
      { nombre: 'Rosa Condori', telefono: '71122334' },
      { nombre: 'Marcelo Flores', telefono: '73344556' },
      { nombre: 'Elsa Mendoza', telefono: '79900112' },
      { nombre: 'Freddy Nina', telefono: '79911223' },
    ],
    entregadas: 4,
    conCalendario: true,
    faltan: [],
    tarde: [
      [0, 1, 6],
      [0, 3, 3],
      [3, 2, 1],
    ],
    pagaronActual: [],
    reglas: ['Aporte de Bs 150 el primer domingo del mes en la sede vecinal.'],
    aceptaron: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
];

/** Generador pseudoaleatorio con semilla: los datos de demostración salen siempre iguales. */
export function aleatorio(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
