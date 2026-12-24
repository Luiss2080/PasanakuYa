import { cercaDelFinal, filasVisibles, quedan, TAMANO_TRAMO } from '../tramos';

describe('listas por tramos (1.000 registros)', () => {
  it('empieza con un tramo y crece de a uno', () => {
    expect(filasVisibles(1000, 1)).toBe(TAMANO_TRAMO);
    expect(filasVisibles(1000, 2)).toBe(TAMANO_TRAMO * 2);
    expect(quedan(1000, 1)).toBe(1000 - TAMANO_TRAMO);
  });
  it('nunca muestra más que el total', () => {
    expect(filasVisibles(12, 3)).toBe(12);
    expect(quedan(12, 1)).toBe(0);
    expect(filasVisibles(0, 1)).toBe(0);
  });
  it('mil filas se muestran todas después de 34 tramos', () => {
    expect(filasVisibles(1000, 34)).toBe(1000);
    expect(quedan(1000, 33)).toBe(10);
  });
  it('detecta cuando el desplazamiento llega al final', () => {
    expect(cercaDelFinal({ contentOffset: { y: 1300 }, layoutMeasurement: { height: 800 }, contentSize: { height: 2400 } })).toBe(true);
    expect(cercaDelFinal({ contentOffset: { y: 0 }, layoutMeasurement: { height: 800 }, contentSize: { height: 2400 } })).toBe(false);
  });
});
