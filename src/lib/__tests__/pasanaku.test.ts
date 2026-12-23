import {
  cuotaDe,
  deudas,
  enlaceWhatsapp,
  estadoAporte,
  estadoGrupo,
  esPuntual,
  fechasRondas,
  generarToken,
  MENSAJES,
  necesitaAceptar,
  normalizarTelefono,
  numeroComprobante,
  ocultarTelefono,
  ordenCupos,
  pozoRonda,
  puntualidad,
  resumenGrupo,
  rondaActual,
  siguienteVersion,
  sortearCupos,
  textoComprobante,
  textoRecordatorio,
  totalCupos,
  validarAporte,
  validarCalendario,
  validarEntrega,
  validarGrupo,
  validarIntercambio,
  validarParticipante,
  validarReglas,
  validarTelefono,
  vistaMiembro,
  type AporteDatos,
  type RondaDatos,
} from '../pasanaku';

const participantes = [
  { id: 1, nombre: 'Ana Quispe', cupos: 1, telefono: '71234567' },
  { id: 2, nombre: 'Beto Mamani', cupos: 2, telefono: '72345678' },
  { id: 3, nombre: 'Carla Rojas', cupos: 1, telefono: null },
];

const rondas: RondaDatos[] = [
  { id: 10, numero: 1, fecha: '2026-12-01', beneficiarioId: 2, entregadaEn: '2026-12-01' },
  { id: 11, numero: 2, fecha: '2026-12-08', beneficiarioId: 1, entregadaEn: '2026-12-08' },
  { id: 12, numero: 3, fecha: '2026-12-15', beneficiarioId: 3, entregadaEn: null },
  { id: 13, numero: 4, fecha: '2026-12-22', beneficiarioId: 2, entregadaEn: null },
];

const aportes: AporteDatos[] = [
  { rondaId: 10, participanteId: 1, monto: 100, fecha: '2026-12-01' },
  { rondaId: 10, participanteId: 2, monto: 200, fecha: '2026-11-30' },
  { rondaId: 10, participanteId: 3, monto: 100, fecha: '2026-12-01' },
  { rondaId: 11, participanteId: 1, monto: 100, fecha: '2026-12-09' },
  { rondaId: 11, participanteId: 2, monto: 200, fecha: '2026-12-08' },
  { rondaId: 11, participanteId: 3, monto: 100, fecha: '2026-12-07' },
  { rondaId: 12, participanteId: 1, monto: 100, fecha: '2026-12-15' },
];

describe('fechas de las rondas', () => {
  it('semanal suma 7 días', () => {
    expect(fechasRondas('2026-12-01', 'semanal', 3)).toEqual(['2026-12-01', '2026-12-08', '2026-12-15']);
  });
  it('quincenal suma 15 días y cruza el año', () => {
    expect(fechasRondas('2026-12-20', 'quincenal', 2)).toEqual(['2026-12-20', '2027-01-04']);
  });
  it('mensual usa el último día si el mes es más corto', () => {
    expect(fechasRondas('2027-01-31', 'mensual', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });
});

describe('montos', () => {
  it('cuenta los cupos y calcula pozo y cuota', () => {
    expect(totalCupos(participantes)).toBe(4);
    expect(pozoRonda(100, 4)).toBe(400);
    expect(cuotaDe(100, 2)).toBe(200);
  });
});

describe('calendario (RP-02)', () => {
  it('ordena por turno y repite los cupos', () => {
    expect(ordenCupos([{ id: 1, cupos: 1, turno: 2 }, { id: 2, cupos: 2, turno: 1 }, { id: 3, cupos: 1, turno: null }])).toEqual([2, 2, 1, 3]);
  });
  it('el sorteo conserva los mismos cupos', () => {
    let s = 7;
    const azar = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const r = sortearCupos([1, 2, 2, 3], azar);
    expect([...r].sort()).toEqual([1, 2, 2, 3]);
  });
  it('acepta un calendario correcto', () => {
    expect(validarCalendario([2, 1, 3, 2], participantes)).toBeNull();
  });
  it('nadie recibe dos veces con un solo cupo', () => {
    expect(validarCalendario([1, 1, 3, 2], participantes)).toBe(MENSAJES.RP02);
  });
  it('avisa si falta asignar un cupo o hay pocos participantes', () => {
    expect(validarCalendario([2, 1, 3], participantes)).toMatch(/falta asignar/);
    expect(validarCalendario([1], [participantes[0]])).toMatch(/al menos 2/);
    expect(validarCalendario([], [])).toMatch(/Agrega participantes/);
  });
  it('no intercambia rondas entregadas ni la misma ronda', () => {
    expect(validarIntercambio({ numero: 1, entregada: true }, { numero: 3, entregada: false })).toMatch(/entregada/);
    expect(validarIntercambio({ numero: 3, entregada: false }, { numero: 3, entregada: false })).toMatch(/distintas/);
    expect(validarIntercambio({ numero: 3, entregada: false }, { numero: 4, entregada: false })).toBeNull();
  });
});

describe('aportes (RP-03 y RP-04)', () => {
  it('el día límite cuenta a tiempo', () => {
    expect(esPuntual('2026-12-15', '2026-12-15')).toBe(true);
    expect(esPuntual('2026-12-16', '2026-12-15')).toBe(false);
    expect(estadoAporte('2026-12-15T22:10:00', '2026-12-15', '2026-12-20')).toBe('a_tiempo');
  });
  it('sin pago: pendiente hasta el día límite, después vencido', () => {
    expect(estadoAporte(null, '2026-12-15', '2026-12-15')).toBe('pendiente');
    expect(estadoAporte(null, '2026-12-15', '2026-12-16')).toBe('vencido');
  });
  it('no se registra dos veces el mismo aporte', () => {
    expect(validarAporte({ yaExiste: true, fecha: '2026-12-10', hoy: '2026-12-10' })).toBe(MENSAJES.RP03);
  });
  it('valida la fecha', () => {
    expect(validarAporte({ yaExiste: false, fecha: '', hoy: '2026-12-10' })).toBe('Completa este campo');
    expect(validarAporte({ yaExiste: false, fecha: '2026-13-01', hoy: '2026-12-10' })).toMatch(/fecha como/);
    expect(validarAporte({ yaExiste: false, fecha: '2026-12-11', hoy: '2026-12-10' })).toMatch(/futura/);
    expect(validarAporte({ yaExiste: false, fecha: '2026-12-10', hoy: '2026-12-10' })).toBeNull();
  });
});

describe('resumen y deudas', () => {
  const datos = { monto: 100, participantes, rondas, aportes, hoy: '2026-12-22' };
  it('ronda actual es la primera sin entregar', () => {
    expect(rondaActual(rondas)?.numero).toBe(3);
  });
  it('calcula el resumen', () => {
    const r = resumenGrupo(datos);
    expect(r.pozo).toBe(400);
    expect(r.entregadas).toBe(2);
    expect(r.estado).toBe('en_curso');
    expect(r.recaudadoActual).toBe(100);
    expect(r.faltaActual).toBe(300);
    expect(r.pagaronActual).toBe(1);
    expect(r.recaudadoTotal).toBe(900);
  });
  it('solo cuentan como deuda las rondas vencidas (la de hoy todavía no)', () => {
    const lista = deudas(datos);
    expect(lista).toEqual([
      { participanteId: 2, nombre: 'Beto Mamani', rondas: [3], monto: 200 },
      { participanteId: 3, nombre: 'Carla Rojas', rondas: [3], monto: 100 },
    ]);
    expect(resumenGrupo(datos).deudaVencida).toBe(300);
    expect(resumenGrupo(datos).morosos).toBe(2);
  });
  it('estado del grupo', () => {
    expect(estadoGrupo(0, 0)).toBe('por_iniciar');
    expect(estadoGrupo(4, 4)).toBe('terminado');
  });
});

describe('entrega del pozo (RP-02)', () => {
  const base = { entregada: false, beneficiarioId: 2, recibidas: 0, cupos: 1, anteriorSinEntregar: false };
  it('permite la entrega normal', () => {
    expect(validarEntrega(base)).toBeNull();
  });
  it('impide recibir más veces que cupos', () => {
    expect(validarEntrega({ ...base, recibidas: 1 })).toBe(MENSAJES.RP02);
    expect(validarEntrega({ ...base, recibidas: 1, cupos: 2 })).toBeNull();
  });
  it('respeta el orden y no entrega dos veces', () => {
    expect(validarEntrega({ ...base, anteriorSinEntregar: true })).toMatch(/anterior/);
    expect(validarEntrega({ ...base, entregada: true })).toMatch(/ya se entregó/);
    expect(validarEntrega({ ...base, beneficiarioId: null })).toMatch(/calendario/);
  });
});

describe('puntualidad (HU-04)', () => {
  it('clasifica los aportes y califica', () => {
    const p = puntualidad(
      [
        { fechaLimite: '2026-12-01', fechaPago: '2026-12-01' },
        { fechaLimite: '2026-12-08', fechaPago: '2026-12-09' },
        { fechaLimite: '2026-12-15', fechaPago: null },
        { fechaLimite: '2026-12-29', fechaPago: null },
      ],
      '2026-12-22',
    );
    expect(p).toMatchObject({ aTiempo: 1, atrasados: 1, vencidos: 1, pendientes: 1, porcentaje: 33, calificacion: 'Riesgosa' });
  });
  it('sin historial', () => {
    expect(puntualidad([], '2026-12-22').calificacion).toBe('Sin historial');
    expect(puntualidad([{ fechaLimite: '2026-12-01', fechaPago: '2026-11-30' }], '2026-12-22').calificacion).toBe('Excelente');
  });
});

describe('reglas (RP-01)', () => {
  it('sube la versión solo si cambia el texto', () => {
    expect(siguienteVersion(null, 'Reglas')).toBe(1);
    expect(siguienteVersion({ version: 2, texto: 'Pagar el lunes' }, ' Pagar el lunes ')).toBeNull();
    expect(siguienteVersion({ version: 2, texto: 'Pagar el lunes' }, 'Pagar el martes')).toBe(3);
  });
  it('pide aceptar de nuevo cuando hay una versión más nueva', () => {
    expect(necesitaAceptar(3, 2)).toBe(true);
    expect(necesitaAceptar(3, 3)).toBe(false);
    expect(necesitaAceptar(1, null)).toBe(true);
    expect(necesitaAceptar(null, null)).toBe(false);
  });
  it('valida el texto', () => {
    expect(validarReglas('  ')).toBe('Completa este campo');
    expect(validarReglas('corto')).toMatch(/20 caracteres/);
    expect(validarReglas('Se paga cada lunes hasta las 20:00')).toBeNull();
  });
});

describe('teléfonos y mensajes', () => {
  it('normaliza celulares bolivianos', () => {
    expect(normalizarTelefono('712 345 67')).toBe('59171234567');
    expect(normalizarTelefono('+591 71234567')).toBe('59171234567');
    expect(normalizarTelefono('')).toBeNull();
  });
  it('valida el teléfono', () => {
    expect(validarTelefono('')).toBeNull();
    expect(validarTelefono('71234567')).toBeNull();
    expect(validarTelefono('+591 71234567')).toBeNull();
    expect(validarTelefono('1234')).toMatch(/8 dígitos/);
    expect(validarTelefono('71a34567')).toMatch(/solo números/);
  });
  it('arma el enlace de WhatsApp', () => {
    expect(enlaceWhatsapp('71234567', 'Hola Ana')).toBe('https://wa.me/59171234567?text=Hola%20Ana');
  });
  it('oculta el teléfono', () => {
    expect(ocultarTelefono('71234567')).toBe('7123••67');
  });
  it('arma comprobante y recordatorio', () => {
    expect(numeroComprobante(3, 2, 41)).toBe('PK-003-02-00041');
    const t = textoComprobante({ numero: 'PK-003-02-00041', grupo: 'Feria', ronda: 2, participante: 'Ana', monto: 100, fecha: '2026-12-08', metodo: 'qr', aTiempo: true, organizador: 'Carmen' });
    expect(t).toContain('Bs 100,00 (QR)');
    expect(t).toContain('08/12/2026 · a tiempo');
    expect(textoRecordatorio({ nombre: 'Beto Mamani', grupo: 'Feria', rondas: [3, 4], monto: 400 })).toContain('las rondas 3, 4: Bs 400,00');
  });
});

describe('vista del participante (HU-05, RP-05)', () => {
  const datos = { monto: 100, participantes, rondas, aportes, hoy: '2026-12-22' };
  it('muestra su estado y su calendario', () => {
    const v = vistaMiembro(datos, 2)!;
    expect(v.misTurnos).toEqual([1, 4]);
    expect(v.yo.cuota).toBe(200);
    expect(v.debo).toBe(200);
    expect(v.rondasDebo).toEqual([3]);
    expect(v.pagado).toBe(400);
    expect(v.calendario[2]).toMatchObject({ numero: 3, beneficiario: 'Carla Rojas', esYo: false, miEstado: 'vencido' });
  });
  it('el enlace no muestra teléfonos ajenos', () => {
    const v = vistaMiembro(datos, 2)!;
    const texto = JSON.stringify({ ...v, yo: { ...v.yo, telefono: null } });
    expect(texto).not.toContain('71234567');
    expect(texto).not.toContain('72345678');
    expect(v.companeros.every((c) => !('telefono' in c))).toBe(true);
  });
  it('devuelve null si el participante no es del grupo', () => {
    expect(vistaMiembro(datos, 99)).toBeNull();
  });
  it('el token es largo y aleatorio', () => {
    const t = generarToken();
    expect(t).toMatch(/^[a-z2-9]{24}$/);
    expect(generarToken()).not.toBe(t);
  });
});

describe('formularios', () => {
  it('valida el pasanaku', () => {
    expect(validarGrupo({ nombre: '', monto: '', fechaInicio: '' }).errores).toEqual({ nombre: 'Completa este campo', monto: 'Completa este campo', fechaInicio: 'Completa este campo' });
    expect(validarGrupo({ nombre: 'Feria', monto: '0', fechaInicio: '2026-02-30' }).errores).toEqual({ monto: 'Escribe un monto mayor a cero', fechaInicio: 'Usa una fecha como 2026-12-31' });
    const ok = validarGrupo({ nombre: 'Feria', monto: '150,50', fechaInicio: '2026-12-01' });
    expect(ok.errores).toEqual({});
    expect(ok.monto).toBe(150.5);
  });
  it('valida el participante y los nombres repetidos', () => {
    expect(validarParticipante({ nombre: 'ana quispe', telefono: '', cupos: 1, nombresUsados: ['Ana Quispe'] }).nombre).toMatch(/Ya hay alguien/);
    expect(validarParticipante({ nombre: 'Dora', telefono: '123', cupos: 4, nombresUsados: [] })).toEqual({ telefono: expect.stringMatching(/8 dígitos/), cupos: 'Elige entre 1 y 3 cupos' });
    expect(validarParticipante({ nombre: 'Dora', telefono: '', cupos: 1, nombresUsados: [] })).toEqual({});
  });
});
