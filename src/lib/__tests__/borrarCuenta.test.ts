import { borrarCuenta } from '../../db/cuentas';
import { baseEnMemoria } from '../../db/pruebas/baseMemoria';

async function sembrar() {
  const db = baseEnMemoria();
  const f = '2026-12-01';
  const usuario = async (u: string, rol: string) => (await db.runAsync("INSERT INTO usuarios (usuario, nombre, rol, sal, clave_hash, creado_en) VALUES (?, ?, ?, 's', 'h', ?)", u, u, rol, f)).lastInsertRowId;
  const carmen = await usuario('carmen', 'organizador');
  const elena = await usuario('elena', 'organizador');
  const jorge = await usuario('jorge', 'participante');
  const ana = await usuario('ana', 'participante');
  const grupo = async (org: number) => (await db.runAsync('INSERT INTO grupos (nombre, monto_aporte, fecha_inicio, organizador_id) VALUES (?, 100, ?, ?)', 'G', f, org)).lastInsertRowId;
  const gc = await grupo(carmen);
  const ge = await grupo(elena);
  const part = async (g: number, nombre: string, u: number | null) => (await db.runAsync('INSERT INTO participantes (grupo_id, nombre, turno, usuario_id) VALUES (?, ?, 1, ?)', g, nombre, u)).lastInsertRowId;
  const pj = await part(gc, 'Jorge', jorge);
  await part(gc, 'Ana', ana);
  const pae = await part(ge, 'Ana', ana);
  const r = (await db.runAsync('INSERT INTO rondas (grupo_id, numero, beneficiario_id, fecha) VALUES (?, 1, ?, ?)', gc, pj, f)).lastInsertRowId;
  await db.runAsync('INSERT INTO aportes (ronda_id, participante_id, monto, pagado) VALUES (?, ?, 100, 1)', r, pj);
  await db.runAsync("INSERT INTO reclamos (participante_id, usuario_id, tema, detalle, creado_en, actualizado_en) VALUES (?, ?, 'Aporte', 'No figura', ?, ?)", pae, ana, f, f);
  await db.runAsync("INSERT INTO preferencias (usuario_id, clave, valor) VALUES (?, 'tema', 'oscuro')", carmen);
  await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('usuario_id', ?)", String(carmen));
  return { db, carmen, elena, jorge, ana, ge };
}

const contar = async (db: ReturnType<typeof baseEnMemoria>, sql: string, ...p: number[]) => (await db.getFirstAsync<{ n: number }>(sql, ...p))!.n;

describe('borrar mi cuenta (datos personales borrables)', () => {
  it('el organizador borra sus pasanakus y los accesos que solo estaban en ellos', async () => {
    const { db, carmen, jorge, ana, ge } = await sembrar();
    await borrarCuenta(db, carmen);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM usuarios WHERE id IN (?, ?)', carmen, jorge)).toBe(0);
    // Ana también está en un pasanaku de Elena: su acceso y lo de Elena quedan.
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM usuarios WHERE id = ?', ana)).toBe(1);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM grupos')).toBe(1);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM participantes WHERE grupo_id = ?', ge)).toBe(1);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM rondas')).toBe(0);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM aportes')).toBe(0);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM preferencias')).toBe(0);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM sesion')).toBe(0);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM reclamos')).toBe(1);
  });
  it('el participante borra su acceso y sus reclamos; su lugar en el pasanaku queda', async () => {
    const { db, ana } = await sembrar();
    await borrarCuenta(db, ana);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM usuarios WHERE id = ?', ana)).toBe(0);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM reclamos')).toBe(0);
    expect(await contar(db, "SELECT COUNT(*) AS n FROM participantes WHERE nombre = 'Ana' AND usuario_id IS NULL")).toBe(2);
  });
  it('si la cuenta no existe no hace nada', async () => {
    const { db } = await sembrar();
    await borrarCuenta(db, 999);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM usuarios')).toBe(4);
  });
});
