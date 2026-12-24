/** Preferencias de la cuenta, guardadas en SQLite como pares clave → valor de texto. */

export type TamanoTexto = 'normal' | 'grande' | 'muy_grande';
export type Movimiento = 'sistema' | 'reducido';
export type Tema = 'claro' | 'oscuro' | 'sistema';

export type Preferencias = {
  /** Notificaciones del teléfono para aportes y turnos. */
  notificaciones: boolean;
  /** Cuántos días antes avisar de un aporte por vencer. */
  diasAviso: 1 | 2 | 3;
  texto: TamanoTexto;
  movimiento: Movimiento;
  /** Claro, oscuro o el que use el teléfono. */
  tema: Tema;
  /** Agrupar el historial por fecha. */
  agruparHistorial: boolean;
};

export const PREFERENCIAS_INICIALES: Preferencias = { notificaciones: true, diasAviso: 2, texto: 'normal', movimiento: 'sistema', tema: 'sistema', agruparHistorial: true };

export const ESCALAS: Record<TamanoTexto, number> = { normal: 1, grande: 1.12, muy_grande: 1.25 };

export const OPCIONES_TEXTO: { valor: TamanoTexto; texto: string }[] = [
  { valor: 'normal', texto: 'Normal' },
  { valor: 'grande', texto: 'Grande' },
  { valor: 'muy_grande', texto: 'Muy grande' },
];

export const OPCIONES_TEMA: { valor: Tema; texto: string; icono: 'sunny' | 'moon' | 'phone-portrait' }[] = [
  { valor: 'claro', texto: 'Claro', icono: 'sunny' },
  { valor: 'oscuro', texto: 'Oscuro', icono: 'moon' },
  { valor: 'sistema', texto: 'Sistema', icono: 'phone-portrait' },
];

/** Tema que se ve: «Sistema» sigue al teléfono (o al navegador); sin dato del sistema, claro. */
export const temaEfectivo = (tema: Tema, sistema: string | null | undefined): 'claro' | 'oscuro' => (tema === 'sistema' ? (sistema === 'dark' ? 'oscuro' : 'claro') : tema);

const booleano = (v: string | undefined, def: boolean) => (v === '1' ? true : v === '0' ? false : def);

/** Lee las filas guardadas; un valor desconocido o dañado vuelve al inicial. */
export function leerPreferencias(filas: { clave: string; valor: string }[]): Preferencias {
  const m = new Map(filas.map((f) => [f.clave, f.valor]));
  const dias = Number(m.get('diasAviso'));
  const texto = m.get('texto');
  const mov = m.get('movimiento');
  const tema = m.get('tema');
  const ini = PREFERENCIAS_INICIALES;
  return {
    notificaciones: booleano(m.get('notificaciones'), ini.notificaciones),
    diasAviso: dias === 1 || dias === 2 || dias === 3 ? dias : ini.diasAviso,
    texto: texto === 'normal' || texto === 'grande' || texto === 'muy_grande' ? texto : ini.texto,
    movimiento: mov === 'sistema' || mov === 'reducido' ? mov : ini.movimiento,
    tema: tema === 'claro' || tema === 'oscuro' || tema === 'sistema' ? tema : ini.tema,
    agruparHistorial: booleano(m.get('agruparHistorial'), ini.agruparHistorial),
  };
}

/** Convierte un cambio en filas para guardar. */
export function aFilas(p: Partial<Preferencias>): { clave: string; valor: string }[] {
  return Object.entries(p).map(([clave, v]) => ({ clave, valor: typeof v === 'boolean' ? (v ? '1' : '0') : String(v) }));
}

/** Escala un tamaño de letra según la preferencia, redondeado a medio punto. */
export const escalar = (tamano: number, texto: TamanoTexto) => Math.round(tamano * ESCALAS[texto] * 2) / 2;
