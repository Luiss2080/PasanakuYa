import { MIGRACIONES } from '../../db/schema';
import { sentencias } from '../../db/index';

describe('migraciones', () => {
  it('ninguna migración tiene «;» dentro de un texto (se pueden partir en sentencias)', () => {
    for (const m of MIGRACIONES) for (const s of sentencias(m)) expect(s.split("'").length % 2).toBe(1);
  });
  it('la v3 crea sus tablas e índices solo si no existen', () => {
    const v3 = sentencias(MIGRACIONES[2]);
    for (const s of v3.filter((x) => /^CREATE/.test(x))) expect(s).toMatch(/IF NOT EXISTS/);
  });
});

import { enlaceVigente, venceEnlace } from '../pasanaku';

describe('vencimiento del enlace de consulta', () => {
  it('dura 90 días; sin fecha de emisión sigue vigente', () => {
    expect(venceEnlace('2026-12-23')).toBe('2027-03-23');
    expect(enlaceVigente('2026-12-23', '2027-03-23')).toBe(true);
    expect(enlaceVigente('2026-12-23', '2027-03-24')).toBe(false);
    expect(enlaceVigente(null, '2030-01-01')).toBe(true);
  });
});
