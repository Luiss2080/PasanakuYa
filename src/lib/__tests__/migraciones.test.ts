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
