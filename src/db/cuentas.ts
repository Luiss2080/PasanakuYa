import type { SQLiteDatabase } from 'expo-sqlite';

import { generarSal, hashClave } from '../lib/hash';
import { esRol, type Rol } from '../lib/roles';

export type Usuario = { id: number; usuario: string; nombre: string; telefono: string | null; rol: Rol; activo: number; avatar: string | null };
type FilaUsuario = Usuario & { sal: string; clave_hash: string };

const COLUMNAS = 'id, usuario, nombre, telefono, rol, activo, avatar';

export const MENSAJE_USUARIO_EXISTE = 'Ese usuario ya existe. Elige otro';

export function buscarUsuario(db: SQLiteDatabase, usuario: string): Promise<FilaUsuario | null> {
  return db.getFirstAsync<FilaUsuario>(`SELECT ${COLUMNAS}, sal, clave_hash FROM usuarios WHERE usuario = ? COLLATE NOCASE`, usuario.trim());
}

export function obtenerUsuario(db: SQLiteDatabase, id: number): Promise<Usuario | null> {
  return db.getFirstAsync<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE id = ?`, id);
}

export async function crearUsuario(db: SQLiteDatabase, datos: { usuario: string; nombre: string; rol: Rol; clave: string; telefono?: string | null }): Promise<number> {
  if (!esRol(datos.rol)) throw new Error('Rol no válido');
  if (await buscarUsuario(db, datos.usuario)) throw new Error(MENSAJE_USUARIO_EXISTE);
  const sal = generarSal();
  const r = await db.runAsync(
    'INSERT INTO usuarios (usuario, nombre, telefono, rol, sal, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?)',
    datos.usuario.trim(),
    datos.nombre.trim(),
    datos.telefono?.trim() || null,
    datos.rol,
    sal,
    hashClave(datos.clave, sal),
    new Date().toISOString(),
  );
  return r.lastInsertRowId;
}

/** Devuelve el usuario si la contraseña coincide y la cuenta está activa; si no, el motivo. */
export async function verificarCredenciales(db: SQLiteDatabase, usuario: string, clave: string): Promise<{ ok: true; usuario: Usuario } | { ok: false; error: string }> {
  const fila = await buscarUsuario(db, usuario);
  if (!fila || hashClave(clave, fila.sal) !== fila.clave_hash) return { ok: false, error: 'Usuario o contraseña incorrectos' };
  if (!fila.activo) return { ok: false, error: 'Esta cuenta está desactivada. Pídele al organizador que la active' };
  const { sal: _sal, clave_hash: _hash, ...datos } = fila;
  return { ok: true, usuario: datos };
}

export async function cambiarClaveUsuario(db: SQLiteDatabase, id: number, nueva: string): Promise<void> {
  const sal = generarSal();
  await db.runAsync('UPDATE usuarios SET sal = ?, clave_hash = ? WHERE id = ?', sal, hashClave(nueva, sal), id);
}

export async function actualizarPerfil(db: SQLiteDatabase, id: number, nombre: string, telefono: string | null): Promise<void> {
  await db.runAsync('UPDATE usuarios SET nombre = ?, telefono = ? WHERE id = ?', nombre.trim(), telefono?.trim() || null, id);
}

export async function guardarAvatar(db: SQLiteDatabase, id: number, avatar: string | null): Promise<void> {
  await db.runAsync('UPDATE usuarios SET avatar = ? WHERE id = ?', avatar, id);
}

export async function leerSesion(db: SQLiteDatabase): Promise<number | null> {
  const fila = await db.getFirstAsync<{ valor: string }>("SELECT valor FROM sesion WHERE clave = 'usuario_id'");
  return fila ? Number(fila.valor) : null;
}

export async function guardarSesion(db: SQLiteDatabase, id: number | null): Promise<void> {
  if (id == null) await db.runAsync("DELETE FROM sesion WHERE clave = 'usuario_id'");
  else await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('usuario_id', ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor", String(id));
}

/**
 * Borra la cuenta y sus datos personales («datos mínimos y borrables»). El organizador se lleva sus
 * pasanakus (con participantes, rondas, aportes, reglas y reclamos) y los accesos de participante que
 * solo estaban en ellos. El participante borra su acceso, sus reclamos y sus avisos; su lugar en el
 * pasanaku (nombre y aportes) es del organizador y queda.
 */
export async function borrarCuenta(db: SQLiteDatabase, id: number): Promise<void> {
  const usuario = await obtenerUsuario(db, id);
  if (!usuario) return;
  await db.withTransactionAsync(async () => {
    if (usuario.rol === 'organizador') {
      const accesos = await db.getAllAsync<{ id: number }>(
        `SELECT DISTINCT u.id FROM usuarios u
         JOIN participantes p ON p.usuario_id = u.id JOIN grupos g ON g.id = p.grupo_id
         WHERE g.organizador_id = ? AND u.rol = 'participante'
           AND NOT EXISTS (SELECT 1 FROM participantes p2 JOIN grupos g2 ON g2.id = p2.grupo_id WHERE p2.usuario_id = u.id AND g2.organizador_id <> ?)`,
        id,
        id,
      );
      await db.runAsync('DELETE FROM grupos WHERE organizador_id = ?', id);
      for (const a of accesos) await db.runAsync('DELETE FROM usuarios WHERE id = ?', a.id);
    }
    await db.runAsync('DELETE FROM usuarios WHERE id = ?', id);
    await db.runAsync("DELETE FROM sesion WHERE clave = 'usuario_id' AND valor = ?", String(id));
  });
}
