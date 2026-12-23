import { agruparPorFecha, filtrarMovimientos, tituloFecha, totales, type Movimiento } from '../historial';

const mov = (id: string, tipo: Movimiento['tipo'], fecha: string, monto: number, extra: Partial<Movimiento> = {}): Movimiento => ({
  id,
  tipo,
  fecha,
  monto,
  titulo: tipo === 'aporte' ? 'Aporte de Ana' : 'Pozo para José',
  detalle: 'Ronda 1',
  grupoId: 1,
  grupo: 'Feria Ceja',
  aporteId: tipo === 'aporte' ? 1 : null,
  rondaId: 1,
  aTiempo: tipo === 'aporte' ? true : null,
  ...extra,
});

const lista = [
  mov('a1', 'aporte', '2026-12-23', 100),
  mov('a2', 'aporte', '2026-12-22', 100, { aTiempo: false, titulo: 'Aporte de José' }),
  mov('e1', 'entrega', '2026-12-18', 800, { grupoId: 2, grupo: 'Familia' }),
  mov('a3', 'aporte', '2026-11-02', 50),
];

describe('historial', () => {
  it('filtra por tipo, atrasos, grupo y búsqueda sin tildes', () => {
    expect(filtrarMovimientos(lista, { tipo: 'entrega', busqueda: '' }).map((m) => m.id)).toEqual(['e1']);
    expect(filtrarMovimientos(lista, { tipo: 'atrasados', busqueda: '' }).map((m) => m.id)).toEqual(['a2']);
    expect(filtrarMovimientos(lista, { tipo: 'todos', busqueda: 'jose' }).map((m) => m.id)).toEqual(['a2', 'e1']);
    expect(filtrarMovimientos(lista, { tipo: 'todos', busqueda: '', grupoId: 2 }).map((m) => m.id)).toEqual(['e1']);
  });
  it('ordena por fecha o monto', () => {
    expect(filtrarMovimientos(lista, { tipo: 'todos', busqueda: '', orden: 'antiguo' })[0].id).toBe('a3');
    expect(filtrarMovimientos(lista, { tipo: 'todos', busqueda: '', orden: 'monto' })[0].id).toBe('e1');
  });
  it('agrupa por fecha relativa', () => {
    expect(tituloFecha('2026-12-23', '2026-12-23')).toBe('Hoy');
    expect(tituloFecha('2026-12-22', '2026-12-23')).toBe('Ayer');
    expect(tituloFecha('2026-12-18', '2026-12-23')).toBe('Esta semana');
    expect(tituloFecha('2026-11-02', '2026-12-23')).toBe('Noviembre 2026');
    const g = agruparPorFecha(filtrarMovimientos(lista, { tipo: 'todos', busqueda: '' }), '2026-12-23');
    expect(g.map((x) => [x.titulo, x.items.length])).toEqual([
      ['Hoy', 1],
      ['Ayer', 1],
      ['Esta semana', 1],
      ['Noviembre 2026', 1],
    ]);
  });
  it('totales', () => {
    expect(totales(lista)).toEqual({ aportes: 250, entregas: 800, cantidad: 4 });
  });
});
