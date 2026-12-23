import { preguntasPara, validarCambioEstado, validarReclamo } from '../ayuda';
import { aFilas, escalar, leerPreferencias, PREFERENCIAS_INICIALES } from '../preferencias';
import { guardarAvatarTexto, leerAvatar } from '../avatar';

describe('ayuda y reclamos', () => {
  it('el participante no ve preguntas solo del organizador', () => {
    expect(preguntasPara('participante').some((p) => p.id === 'aporte')).toBe(false);
    expect(preguntasPara('organizador').some((p) => p.id === 'aporte')).toBe(true);
  });
  it('valida el reclamo', () => {
    expect(validarReclamo({ participanteId: null, tema: 'x', detalle: 'corto' })).toEqual({ pasanaku: 'Elegí el pasanaku', tema: 'Elegí un tema', detalle: expect.stringMatching(/10 caracteres/) });
    expect(validarReclamo({ participanteId: 1, tema: 'pago', detalle: 'Pagué el lunes en efectivo' })).toEqual({});
  });
  it('el estado solo avanza y resolver pide respuesta', () => {
    expect(validarCambioEstado('en_revision', 'abierto', '')).toMatch(/ya está/);
    expect(validarCambioEstado('abierto', 'resuelto', '')).toMatch(/respuesta/);
    expect(validarCambioEstado('abierto', 'en_revision', '')).toBeNull();
  });
});

describe('preferencias', () => {
  it('lee con valores iniciales si faltan o están dañados', () => {
    expect(leerPreferencias([])).toEqual(PREFERENCIAS_INICIALES);
    expect(leerPreferencias([{ clave: 'diasAviso', valor: '9' }, { clave: 'texto', valor: 'grande' }, { clave: 'notificaciones', valor: '0' }])).toEqual({ ...PREFERENCIAS_INICIALES, texto: 'grande', notificaciones: false });
  });
  it('ida y vuelta por filas', () => {
    const p = { ...PREFERENCIAS_INICIALES, movimiento: 'reducido' as const, diasAviso: 3 as const };
    expect(leerPreferencias(aFilas(p))).toEqual(p);
  });
  it('escala el texto', () => {
    expect(escalar(14, 'normal')).toBe(14);
    expect(escalar(14, 'muy_grande')).toBe(17.5);
  });
});

describe('avatar', () => {
  it('lee y guarda; rechaza valores inválidos', () => {
    expect(leerAvatar(guardarAvatarTexto({ icono: 'star', color: '#db2777' }))).toEqual({ icono: 'star', color: '#db2777' });
    expect(leerAvatar('cohete:#000')).toBeNull();
    expect(leerAvatar(null)).toBeNull();
  });
});
