# Modelo de datos — PasanakuYa

Base SQLite local (expo-sqlite). La parte 1 describe **las tablas que ya existen en el código**; la parte 2, los **cambios propuestos** para la propuesta.

## Convenciones
- Claves `id INTEGER PRIMARY KEY AUTOINCREMENT`; referencias `<entidad>_id`.
- Fechas como texto ISO 8601. Importes como `REAL`, redondeados a 2 decimales al calcular.
- Las migraciones van en `src/db/schema.ts`: se agrega una al final y **nunca se edita una publicada**.
- Activar `PRAGMA foreign_keys = ON` y usar transacciones cuando se escriben varias tablas.
- Consultas siempre con parámetros, sin concatenar texto del usuario.

## 1. Tablas actuales

### `grupos`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| nombre | TEXT | Texto |
| monto_aporte | REAL | Importe en Bs, mayor o igual a 0 |
| frecuencia | TEXT | Texto |
| fecha_inicio | TEXT | Fecha en formato ISO 8601 |

### `participantes`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| grupo_id | INTEGER | Referencia a la tabla relacionada |
| nombre | TEXT | Texto |
| telefono | TEXT | Teléfono con código de país para WhatsApp |
| turno | INTEGER | Número |

### `rondas`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| grupo_id | INTEGER | Referencia a la tabla relacionada |
| numero | INTEGER | Número |
| beneficiario_id | INTEGER | Referencia a la tabla relacionada |
| fecha | TEXT | Fecha en formato ISO 8601 |

### `aportes`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| ronda_id | INTEGER | Referencia a la tabla relacionada |
| participante_id | INTEGER | Referencia a la tabla relacionada |
| monto | REAL | Importe en Bs, mayor o igual a 0 |
| fecha | TEXT | Fecha en formato ISO 8601 |
| pagado | INTEGER | Número |

## 2. Cambios propuestos

El SQL es una guía. Antes de aplicarlo, comparalo con las tablas actuales: si un concepto ya existe con otro nombre, reutilizalo en lugar de duplicarlo, y definí las referencias y valores por defecto.

### HU-01 Reglas del grupo y aceptación

Tabla nueva `reglas`:

```sql
CREATE TABLE reglas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grupo_id INTEGER,
  texto TEXT,
  version INTEGER
);
```

- `grupo_id`: referencia a la tabla relacionada.
- `texto`: texto.
- `version`: número.

Tabla nueva `aceptaciones`:

```sql
CREATE TABLE aceptaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  miembro_id INTEGER,
  fecha TEXT
);
```

- `miembro_id`: referencia a la tabla relacionada.
- `fecha`: fecha en formato iso 8601.

Regla a respetar: Si cambian las reglas se vuelve a pedir aceptación.

### HU-02 Calendario de turnos

Tabla nueva `turnos`:

```sql
CREATE TABLE turnos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grupo_id INTEGER,
  ronda INTEGER,
  miembro_id INTEGER,
  fecha TEXT
);
```

- `grupo_id`: referencia a la tabla relacionada.
- `ronda`: número.
- `miembro_id`: referencia a la tabla relacionada.
- `fecha`: fecha en formato iso 8601.

Regla a respetar: Nadie recibe dos veces con un solo cupo.

### HU-03 Comprobante por aporte

Columnas nuevas en `aportes`:

```sql
ALTER TABLE aportes ADD COLUMN turno_id INTEGER;
ALTER TABLE aportes ADD COLUMN miembro_id INTEGER;
```

- `turno_id`: referencia a la tabla relacionada.
- `miembro_id`: referencia a la tabla relacionada.

Regla a respetar: No se registra dos veces el mismo aporte.

### HU-04 Historial de puntualidad

No agrega tablas: se resuelve con una consulta sobre aportes y turnos.

### HU-05 Vista para cada miembro

Tabla nueva `miembros`:

```sql
CREATE TABLE miembros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT
);
```

- `token`: identificador aleatorio largo para enlaces.

Regla a respetar: El enlace no muestra teléfonos ajenos.

## 3. Integridad y validaciones
- RP-01: Si cambian las reglas se vuelve a pedir aceptación. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-02: Nadie recibe dos veces con un solo cupo. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-03: No se registra dos veces el mismo aporte. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-04: Un aporte del día límite cuenta a tiempo. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-05: El enlace no muestra teléfonos ajenos. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.

## 4. Índices recomendados
- Un índice por cada columna `_id` usada en listados.
- Un índice por las fechas que se filtran.

## 5. Respaldo y privacidad
- Exportar todas las tablas a un archivo con fecha y permitir restaurarlo en una instalación limpia.
- No guardar datos que ninguna pantalla use.
- Borrar un registro borra también sus fotos y archivos.
