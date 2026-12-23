import { htmlComprobante } from '../comprobantePdf';

describe('htmlComprobante', () => {
  const base = { numero: 'PK-001-02-00010', grupo: 'Feria <Sábado>', ronda: 2, participante: 'Ana', monto: 200, fecha: '2026-12-08', fechaLimite: '2026-12-08', metodo: 'qr', aTiempo: true, organizador: 'Carmen', nota: null };
  it('incluye los datos y escapa el texto', () => {
    const html = htmlComprobante(base);
    expect(html).toContain('Bs 200,00');
    expect(html).toContain('Feria &lt;Sábado&gt;');
    expect(html).toContain('Pagado a tiempo');
    expect(html).toContain('08/12/2026');
  });
  it('marca el pago fuera de fecha', () => {
    expect(htmlComprobante({ ...base, aTiempo: false, nota: 'pagó la hija' })).toContain('Pagado fuera de fecha');
  });
});
