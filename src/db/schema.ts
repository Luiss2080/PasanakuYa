// Cada elemento es una migración. Para cambiar el esquema, AGREGÁ uno nuevo al final;
// nunca edites uno ya publicado.
export const MIGRACIONES: string[] = [
  `CREATE TABLE grupos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, monto_aporte REAL NOT NULL, frecuencia TEXT NOT NULL DEFAULT 'semanal', fecha_inicio TEXT NOT NULL);
CREATE TABLE participantes (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo_id INTEGER NOT NULL REFERENCES grupos(id) ON DELETE CASCADE, nombre TEXT NOT NULL, telefono TEXT, turno INTEGER);
CREATE TABLE rondas (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo_id INTEGER NOT NULL REFERENCES grupos(id) ON DELETE CASCADE, numero INTEGER NOT NULL, beneficiario_id INTEGER REFERENCES participantes(id), fecha TEXT NOT NULL);
CREATE TABLE aportes (id INTEGER PRIMARY KEY AUTOINCREMENT, ronda_id INTEGER NOT NULL REFERENCES rondas(id) ON DELETE CASCADE, participante_id INTEGER NOT NULL REFERENCES participantes(id) ON DELETE CASCADE, monto REAL NOT NULL, fecha TEXT, pagado INTEGER NOT NULL DEFAULT 0);`,
  // v2: cuentas con rol (organizador y participante), sesión recordada, reglas con versión y aceptación
  // (HU-01, RP-01), cupos y enlace de consulta por participante (RP-02, HU-05), entrega del pozo,
  // método y número de comprobante (HU-03) y un solo aporte por participante y ronda (RP-03).
  `CREATE TABLE usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, nombre TEXT NOT NULL, telefono TEXT, rol TEXT NOT NULL CHECK (rol IN ('organizador', 'participante')), sal TEXT NOT NULL, clave_hash TEXT NOT NULL, activo INTEGER NOT NULL DEFAULT 1, creado_en TEXT NOT NULL);
CREATE TABLE sesion (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
ALTER TABLE grupos ADD COLUMN organizador_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE;
ALTER TABLE grupos ADD COLUMN descripcion TEXT;
ALTER TABLE grupos ADD COLUMN categoria TEXT NOT NULL DEFAULT 'barrio';
ALTER TABLE grupos ADD COLUMN creado_en TEXT;
ALTER TABLE participantes ADD COLUMN cupos INTEGER NOT NULL DEFAULT 1;
ALTER TABLE participantes ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL;
ALTER TABLE participantes ADD COLUMN token TEXT;
ALTER TABLE participantes ADD COLUMN nota TEXT;
ALTER TABLE rondas ADD COLUMN entregada_en TEXT;
ALTER TABLE rondas ADD COLUMN monto_entregado REAL;
ALTER TABLE aportes ADD COLUMN metodo TEXT NOT NULL DEFAULT 'efectivo';
ALTER TABLE aportes ADD COLUMN nota TEXT;
ALTER TABLE aportes ADD COLUMN comprobante TEXT;
ALTER TABLE aportes ADD COLUMN registrado_en TEXT;
DELETE FROM aportes WHERE id NOT IN (SELECT MIN(id) FROM aportes GROUP BY ronda_id, participante_id);
CREATE UNIQUE INDEX idx_aporte_unico ON aportes (ronda_id, participante_id);
CREATE UNIQUE INDEX idx_participante_token ON participantes (token);
CREATE INDEX idx_grupos_organizador ON grupos (organizador_id);
CREATE INDEX idx_participantes_grupo ON participantes (grupo_id);
CREATE INDEX idx_participantes_usuario ON participantes (usuario_id);
CREATE INDEX idx_rondas_grupo ON rondas (grupo_id, numero);
CREATE INDEX idx_rondas_fecha ON rondas (fecha);
CREATE INDEX idx_aportes_participante ON aportes (participante_id);
CREATE TABLE reglas (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo_id INTEGER NOT NULL REFERENCES grupos(id) ON DELETE CASCADE, texto TEXT NOT NULL, version INTEGER NOT NULL, creado_en TEXT NOT NULL, UNIQUE (grupo_id, version));
CREATE TABLE aceptaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, participante_id INTEGER NOT NULL REFERENCES participantes(id) ON DELETE CASCADE, regla_id INTEGER NOT NULL REFERENCES reglas(id) ON DELETE CASCADE, fecha TEXT NOT NULL, UNIQUE (participante_id, regla_id));`,
  // v3: avisos con leído y archivado, preferencias por cuenta, favoritos, reclamos al organizador con
  // estado y respuesta, y avatar del perfil.
  `CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, clave TEXT NOT NULL, tipo TEXT NOT NULL, titulo TEXT NOT NULL, mensaje TEXT NOT NULL, ruta TEXT, creado_en TEXT NOT NULL, leido_en TEXT, archivado INTEGER NOT NULL DEFAULT 0, UNIQUE (usuario_id, clave));
CREATE INDEX IF NOT EXISTS idx_avisos_usuario ON avisos (usuario_id, archivado, creado_en);
CREATE TABLE IF NOT EXISTS preferencias (usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, clave TEXT NOT NULL, valor TEXT NOT NULL, PRIMARY KEY (usuario_id, clave));
CREATE TABLE IF NOT EXISTS favoritos (usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, grupo_id INTEGER NOT NULL REFERENCES grupos(id) ON DELETE CASCADE, creado_en TEXT NOT NULL, PRIMARY KEY (usuario_id, grupo_id));
CREATE TABLE IF NOT EXISTS reclamos (id INTEGER PRIMARY KEY AUTOINCREMENT, participante_id INTEGER NOT NULL REFERENCES participantes(id) ON DELETE CASCADE, usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, tema TEXT NOT NULL, detalle TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'en_revision', 'resuelto')), respuesta TEXT, creado_en TEXT NOT NULL, actualizado_en TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_reclamos_participante ON reclamos (participante_id);
ALTER TABLE usuarios ADD COLUMN avatar TEXT;`,
  // v4: el enlace de consulta vence (riesgo «un enlace compartido expone datos»): fecha de emisión.
  `ALTER TABLE participantes ADD COLUMN token_creado TEXT;
UPDATE participantes SET token_creado = date('now', 'localtime') WHERE token IS NOT NULL AND token_creado IS NULL;`,
];

/** Tablas de datos de un organizador, en orden de inserción (respaldo y restauración). */
export const TABLAS = ['grupos', 'participantes', 'reglas', 'rondas', 'aportes', 'aceptaciones'] as const;
