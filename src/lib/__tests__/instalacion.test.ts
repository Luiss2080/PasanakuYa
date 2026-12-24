import { migrarBaseDeDatos } from '../../db';
import { baseEnMemoria } from '../../db/pruebas/baseMemoria';
import { MIGRACIONES } from '../../db/schema';

const version = async (db: ReturnType<typeof baseEnMemoria>) => (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version;

describe('instalación limpia y actualización (F1-T3)', () => {
  it('en una instalación limpia la base se crea sola con todas las tablas', async () => {
    const db = baseEnMemoria(false);
    await migrarBaseDeDatos(db);
    expect(await version(db)).toBe(MIGRACIONES.length);
    const tablas = (await db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")).map((t) => t.name);
    for (const t of ['grupos', 'participantes', 'rondas', 'aportes', 'usuarios', 'reglas', 'aceptaciones', 'avisos', 'preferencias', 'favoritos', 'reclamos']) expect(tablas).toContain(t);
  });
  it('abrir la app otra vez no repite migraciones', async () => {
    const db = baseEnMemoria(false);
    await migrarBaseDeDatos(db);
    await migrarBaseDeDatos(db);
    expect(await version(db)).toBe(MIGRACIONES.length);
  });
  it('actualizar desde la versión anterior no pierde datos', async () => {
    const db = baseEnMemoria(false);
    await db.execAsync(MIGRACIONES[0]);
    await db.execAsync('PRAGMA user_version = 1');
    await db.runAsync("INSERT INTO grupos (nombre, monto_aporte, frecuencia, fecha_inicio) VALUES ('Feria', 100, 'semanal', '2026-12-01')");
    await migrarBaseDeDatos(db);
    expect(await version(db)).toBe(MIGRACIONES.length);
    expect(await db.getFirstAsync('SELECT nombre, categoria FROM grupos')).toEqual({ nombre: 'Feria', categoria: 'barrio' });
  });
});
