import { avisosOrganizador, avisosParticipante, avisosReclamos, recordatoriosOrganizador, recordatoriosParticipante, sinLeer, type PasanakuParaAvisos } from '../avisos';

const hoy = '2026-12-23';

describe('avisos del organizador', () => {
  it('avisa atrasos, rondas por vencer y pozos listos', () => {
    const lista = avisosOrganizador(
      [
        { grupoId: 1, nombre: 'Feria', actual: { id: 10, numero: 3, fecha: '2026-12-24', faltan: 2, completa: false }, deudores: [{ nombre: 'Ana', rondas: [1, 2], monto: 200 }] },
        { grupoId: 2, nombre: 'Familia', actual: { id: 20, numero: 1, fecha: '2026-12-20', faltan: 0, completa: true }, deudores: [] },
        { grupoId: 3, nombre: 'Lejos', actual: { id: 30, numero: 1, fecha: '2027-01-30', faltan: 4, completa: false }, deudores: [] },
      ],
      hoy,
      2,
    );
    expect(lista.map((a) => a.clave)).toEqual(['vencido:g1:2', 'por_vencer:r10', 'entrega:r20']);
    expect(lista[0].mensaje).toContain('Bs 200,00');
    expect(lista[1].titulo).toContain('mañana');
  });
  it('recordatorio la mañana del día límite, solo si falta y es futuro', () => {
    const r = recordatoriosOrganizador(
      [
        { grupoId: 1, nombre: 'Feria', actual: { id: 10, numero: 3, fecha: '2026-12-24', faltan: 2, completa: false }, deudores: [] },
        { grupoId: 2, nombre: 'Hoy', actual: { id: 11, numero: 1, fecha: hoy, faltan: 2, completa: false }, deudores: [] },
        { grupoId: 3, nombre: 'Lista', actual: { id: 12, numero: 1, fecha: '2026-12-28', faltan: 0, completa: true }, deudores: [] },
      ],
      hoy,
    );
    expect(r.map((x) => x.id)).toEqual(['ronda-10']);
  });
  it('la clave del atraso cambia solo si hay más aportes vencidos', () => {
    const g = { grupoId: 1, nombre: 'F', actual: null, deudores: [{ nombre: 'A', rondas: [1], monto: 50 }] };
    expect(avisosOrganizador([g], hoy, 2)[0].clave).toBe(avisosOrganizador([g], '2026-12-30', 2)[0].clave);
  });
});

const miembro: PasanakuParaAvisos = {
  participanteId: 7,
  grupo: 'Feria',
  cuota: 100,
  calendario: [
    { numero: 1, fecha: '2026-12-10', esYo: false, entregada: true, miEstado: 'vencido' },
    { numero: 2, fecha: '2026-12-25', esYo: true, entregada: false, miEstado: 'pendiente' },
    { numero: 3, fecha: '2027-01-08', esYo: false, entregada: false, miEstado: 'pendiente' },
  ],
  rondasDebo: [1],
  reglasPendientes: 2,
};

describe('avisos del participante', () => {
  it('deuda, aporte por vencer, turno y reglas', () => {
    const tipos = avisosParticipante([miembro], hoy, 2).map((a) => a.tipo);
    expect(tipos).toEqual(['vencido', 'por_vencer', 'turno', 'reglas']);
  });
  it('sin el aporte por vencer si falta más que los días elegidos', () => {
    expect(avisosParticipante([miembro], hoy, 1).map((a) => a.tipo)).not.toContain('por_vencer');
  });
  it('programa recordatorios futuros ordenados', () => {
    const r = recordatoriosParticipante([miembro], hoy, 2);
    expect(r.map((x) => [x.id, x.fecha])).toEqual([
      ['turno-7-2', '2026-12-25'],
      ['aporte-7-3', '2027-01-06'],
    ]);
  });
});

describe('avisos de reclamos', () => {
  const r = [
    { id: 1, grupo: 'F', autor: 'Ana', tema: 'Un pago no figura', estado: 'abierto', respuesta: null },
    { id: 2, grupo: 'F', autor: 'Ana', tema: 'Mi turno', estado: 'resuelto', respuesta: 'Listo' },
  ];
  it('el organizador ve los abiertos; el participante los cambios', () => {
    expect(avisosReclamos(r, 'organizador').map((a) => a.clave)).toEqual(['reclamo:1']);
    expect(avisosReclamos(r, 'participante').map((a) => a.clave)).toEqual(['reclamo:2:resuelto']);
  });
  it('cuenta sin leer', () => {
    expect(sinLeer([{ leido_en: null }, { leido_en: '2026-12-01' }])).toBe(1);
  });
});
