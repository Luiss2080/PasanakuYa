import { acumulado, aportesPorRonda, arcos, maximo, porcionesPuntualidad, porMes } from '../estadisticas';
import { puntualidad } from '../pasanaku';

describe('estadísticas', () => {
  it('recaudado por ronda con la meta del pozo', () => {
    const b = aportesPorRonda(
      [
        { id: 2, numero: 2, entregadaEn: null },
        { id: 1, numero: 1, entregadaEn: '2026-12-01' },
      ],
      [
        { rondaId: 1, monto: 100 },
        { rondaId: 1, monto: 100 },
        { rondaId: 2, monto: 50 },
      ],
      200,
      2,
    );
    expect(b.map((x) => [x.etiqueta, x.valor, x.resaltada])).toEqual([
      ['R1', 200, false],
      ['R2', 50, true],
    ]);
    expect(maximo(b)).toBe(200);
  });
  it('por mes rellena los meses vacíos y acumula', () => {
    const m = porMes([
      { fecha: '2026-11-03', monto: 100 },
      { fecha: '2027-01-10', monto: 50 },
      { fecha: '2026-11-20', monto: 100 },
    ]);
    expect(m.map((x) => [x.clave, x.etiqueta, x.valor])).toEqual([
      ['2026-11', 'nov', 200],
      ['2026-12', 'dic', 0],
      ['2027-01', 'ene', 50],
    ]);
    expect(acumulado(m).map((x) => x.valor)).toEqual([200, 200, 250]);
    expect(porMes([])).toEqual([]);
  });
  it('porciones y arcos de la dona', () => {
    const p = puntualidad(
      [
        { fechaLimite: '2026-12-01', fechaPago: '2026-11-30' },
        { fechaLimite: '2026-12-08', fechaPago: '2026-12-09' },
        { fechaLimite: '2026-12-30', fechaPago: null },
      ],
      '2026-12-23',
    );
    const porciones = porcionesPuntualidad(p);
    expect(porciones.map((x) => x.clave)).toEqual(['a_tiempo', 'atrasado', 'pendiente']);
    const a = arcos(porciones);
    expect(a[0]).toEqual({ inicio: 0, fin: 1 / 3 });
    expect(a[2].fin).toBeCloseTo(1);
  });
});
