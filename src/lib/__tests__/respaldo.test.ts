import { FORMATO, leerRespaldo, MENSAJE_ARCHIVO_INVALIDO, resumenRespaldo } from '../respaldo';

const valido = {
  formato: FORMATO,
  version: 1,
  creado: '2026-12-22T10:00:00.000Z',
  organizador: 'Carmen',
  tablas: { grupos: [{ id: 1, nombre: 'Feria' }], participantes: [{ id: 3, grupo_id: 1 }], reglas: [], rondas: [{ id: 5 }], aportes: [], aceptaciones: [] },
};

describe('respaldo', () => {
  it('lee un respaldo válido y lo resume', () => {
    const r = leerRespaldo(JSON.stringify(valido));
    expect(resumenRespaldo(r)).toEqual({ grupos: 1, participantes: 1, rondas: 1, aportes: 0 });
  });
  it('rechaza archivos que no son respaldos', () => {
    expect(() => leerRespaldo('no es json')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ formato: 'otro' }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo(JSON.stringify({ ...valido, tablas: { ...valido.tablas, aportes: [{ sinId: true }] } }))).toThrow(MENSAJE_ARCHIVO_INVALIDO);
  });
  it('rechaza versiones más nuevas', () => {
    expect(() => leerRespaldo(JSON.stringify({ ...valido, version: 9 }))).toThrow(/más nueva/);
  });
});
