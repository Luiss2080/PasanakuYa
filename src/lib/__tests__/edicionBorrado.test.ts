import { actualizarGrupo, actualizarParticipante, borrarGrupo, borrarParticipante, crearGrupo, crearParticipante } from '../../db/consultas';
import { baseEnMemoria } from '../../db/pruebas/baseMemoria';
import { guardarCalendario, registrarAporte } from '../../db/rondas';

const datos = { nombre: 'Feria', monto: 100, frecuencia: 'semanal' as const, fechaInicio: '2026-12-01', descripcion: '', categoria: 'feria', reglas: 'Se paga el sábado' };
const persona = (nombre: string) => ({ nombre, telefono: '', cupos: 1, nota: '' });

async function preparar() {
  const db = baseEnMemoria();
  const org = (await db.runAsync("INSERT INTO usuarios (usuario, nombre, rol, sal, clave_hash, creado_en) VALUES ('carmen', 'Carmen', 'organizador', 's', 'h', '2026-12-01')")).lastInsertRowId;
  const g = await crearGrupo(db, org, datos);
  const a = (await crearParticipante(db, g, persona('Ana'))).id;
  const b = (await crearParticipante(db, g, persona('Beto'))).id;
  return { db, g, a, b };
}
const contar = async (db: ReturnType<typeof baseEnMemoria>, sql: string, ...p: number[]) => (await db.getFirstAsync<{ n: number }>(sql, ...p))!.n;

describe('edición y borrado (F1-T4, F1-T5, F1-T6)', () => {
  it('editar el pasanaku sin aportes recalcula las fechas del calendario', async () => {
    const { db, g, a, b } = await preparar();
    await guardarCalendario(db, g, [a, b]);
    await actualizarGrupo(db, g, { ...datos, nombre: 'Feria nueva', frecuencia: 'quincenal' });
    expect(await db.getFirstAsync('SELECT nombre, frecuencia FROM grupos WHERE id = ?', g)).toEqual({ nombre: 'Feria nueva', frecuencia: 'quincenal' });
    expect((await db.getAllAsync<{ fecha: string }>('SELECT fecha FROM rondas WHERE grupo_id = ? ORDER BY numero', g)).map((r) => r.fecha)).toEqual(['2026-12-01', '2026-12-16']);
  });
  it('con aportes ya no se cambia el monto (los totales salen de los aportes)', async () => {
    const { db, g, a, b } = await preparar();
    await guardarCalendario(db, g, [a, b]);
    const ronda = (await db.getFirstAsync<{ id: number }>('SELECT id FROM rondas WHERE grupo_id = ? AND numero = 1', g))!.id;
    await registrarAporte(db, { rondaId: ronda, participanteId: a, fecha: '2026-12-01', metodo: 'efectivo', nota: '' });
    await expect(actualizarGrupo(db, g, { ...datos, monto: 200 })).rejects.toThrow(/ya tiene aportes/);
    await expect(borrarParticipante(db, b)).rejects.toThrow(/ya empezó/);
  });
  it('editar un participante cambia sus datos', async () => {
    const { db, a } = await preparar();
    await actualizarParticipante(db, a, { ...persona('Ana María'), telefono: '71234567' });
    expect(await db.getFirstAsync('SELECT nombre, telefono FROM participantes WHERE id = ?', a)).toEqual({ nombre: 'Ana María', telefono: '71234567' });
  });
  it('borrar el pasanaku borra también participantes, rondas, aportes y reglas', async () => {
    const { db, g, a, b } = await preparar();
    await guardarCalendario(db, g, [a, b]);
    const ronda = (await db.getFirstAsync<{ id: number }>('SELECT id FROM rondas WHERE grupo_id = ? AND numero = 1', g))!.id;
    await registrarAporte(db, { rondaId: ronda, participanteId: b, fecha: '2026-12-01', metodo: 'efectivo', nota: '' });
    await borrarGrupo(db, g);
    for (const t of ['grupos', 'participantes', 'rondas', 'aportes', 'reglas']) expect(await contar(db, `SELECT COUNT(*) AS n FROM ${t}`)).toBe(0);
  });
  it('borrar un participante sin aportes rehace el calendario', async () => {
    const { db, g, a, b } = await preparar();
    await guardarCalendario(db, g, [a, b]);
    expect(await borrarParticipante(db, b)).toEqual({ calendarioBorrado: true });
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM participantes WHERE grupo_id = ?', g)).toBe(1);
    expect(await contar(db, 'SELECT COUNT(*) AS n FROM rondas WHERE grupo_id = ?', g)).toBe(0);
  });
});
