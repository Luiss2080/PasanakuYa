/** Cálculos de la pantalla de estadísticas (puntualidad, aportes por ronda, ahorro acumulado). */
import type { Puntualidad } from './pasanaku';
import { redondear } from './pasanaku';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

export type Barra = { clave: string; etiqueta: string; valor: number; meta?: number; resaltada?: boolean };

/** Recaudado en cada ronda frente al pozo esperado. */
export function aportesPorRonda(rondas: { id: number; numero: number; entregadaEn: string | null }[], aportes: { rondaId: number; monto: number }[], pozo: number, actualId: number | null): Barra[] {
  return [...rondas]
    .sort((a, b) => a.numero - b.numero)
    .map((r) => ({
      clave: String(r.id),
      etiqueta: `R${r.numero}`,
      valor: redondear(aportes.filter((a) => a.rondaId === r.id).reduce((s, a) => s + a.monto, 0)),
      meta: pozo,
      resaltada: r.id === actualId,
    }));
}

/** Total por mes (AAAA-MM) de una lista de pagos, con los meses vacíos intermedios en cero. */
export function porMes(pagos: { fecha: string; monto: number }[]): Barra[] {
  if (!pagos.length) return [];
  const suma = new Map<string, number>();
  for (const p of pagos) {
    const mes = p.fecha.slice(0, 7);
    suma.set(mes, (suma.get(mes) ?? 0) + p.monto);
  }
  const meses = [...suma.keys()].sort();
  const [ai, mi] = meses[0].split('-').map(Number);
  const [af, mf] = meses[meses.length - 1].split('-').map(Number);
  const res: Barra[] = [];
  for (let a = ai, m = mi; a < af || (a === af && m <= mf); m === 12 ? ((a += 1), (m = 1)) : (m += 1)) {
    const clave = `${a}-${String(m).padStart(2, '0')}`;
    res.push({ clave, etiqueta: MESES[m - 1], valor: redondear(suma.get(clave) ?? 0) });
  }
  return res;
}

/** Suma acumulada de una serie (para la línea de ahorro). */
export function acumulado(barras: Barra[]): Barra[] {
  let total = 0;
  return barras.map((b) => {
    total = redondear(total + b.valor);
    return { ...b, valor: total };
  });
}

export type Porcion = { clave: string; texto: string; valor: number; color: string };

/** Porciones de la dona de puntualidad (solo las que tienen valor). */
export function porcionesPuntualidad(p: Puntualidad): Porcion[] {
  return [
    { clave: 'a_tiempo', texto: 'A tiempo', valor: p.aTiempo, color: '#16a34a' },
    { clave: 'atrasado', texto: 'Con atraso', valor: p.atrasados, color: '#f59e0b' },
    { clave: 'vencido', texto: 'Vencidos', valor: p.vencidos, color: '#dc2626' },
    { clave: 'pendiente', texto: 'Por pagar', valor: p.pendientes, color: '#c4b5fd' },
  ].filter((x) => x.valor > 0);
}

/** Ángulos de cada porción (0 a 1) para dibujar la dona. */
export function arcos(porciones: { valor: number }[]): { inicio: number; fin: number }[] {
  const total = porciones.reduce((s, p) => s + p.valor, 0);
  let inicio = 0;
  return porciones.map((p) => {
    const fin = total ? inicio + p.valor / total : inicio;
    const arco = { inicio, fin };
    inicio = fin;
    return arco;
  });
}

/** Valor máximo de una serie para escalar las barras (nunca cero). */
export const maximo = (barras: Barra[]) => Math.max(1, ...barras.map((b) => Math.max(b.valor, b.meta ?? 0)));
