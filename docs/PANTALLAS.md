# Pantallas — PasanakuYa

## Mapa de navegación
```
app/index.tsx  (Lista principal)
├── app/nuevo.tsx  (Alta)
├── app/detalle/[id].tsx  (Detalle)
├── app/reglas-grupo-y-aceptacion.tsx  (HU-01, propuesta)
├── app/calendario-turnos.tsx  (HU-02, propuesta)
├── app/comprobante-aporte.tsx  (HU-03, propuesta)
├── app/historial-puntualidad.tsx  (HU-04, propuesta)
└── app/vista-miembro.tsx  (HU-05, propuesta)
```
Las rutas marcadas como propuesta son sugeridas; algunas pueden quedar como sección del detalle.

## Elementos comunes
- Encabezado con título y botón volver.
- Botón principal abajo, visible con el teclado cerrado.
- Estado **cargando**, estado **vacío** con la acción para empezar y estado **error** con «Reintentar».
- Confirmación antes de borrar o anular.

## Pantallas ya programadas

### Lista principal — `app/index.tsx`
- **Objetivo:** Ver registros y abrir uno.
- **Estado vacío:** «Todavía no hay registros».
- **Hecho:** editar, borrar y buscar (con filtros por chips).

### Alta — `app/nuevo.tsx`
- **Objetivo:** Cargar un registro nuevo con validación.
- **Estado vacío:** «Todavía no hay registros».
- **Hecho:** editar, borrar y buscar (con filtros por chips).

### Detalle — `app/detalle/[id].tsx`
- **Objetivo:** Ver el registro, sus movimientos y el total.
- **Estado vacío:** «Todavía no hay registros».
- **Hecho:** editar, borrar y buscar (con filtros por chips).

## Pantallas nuevas (segunda vuelta)

| Ruta | Pantalla | Rol |
|---|---|---|
| `app/bienvenida.tsx` | Bienvenida guiada de 3 pasos con «Saltar» (la primera vez) | Todos |
| `app/notificaciones.tsx` | Avisos: sin leer, filtros, marcar todos, deslizar para archivar con «Deshacer» | Ambos |
| `app/estadisticas.tsx` | Estadísticas con gráficos animados (dona de puntualidad, barras por ronda y por mes, ahorro) | Ambos |
| `app/historial.tsx` | Historial con buscador, chips, orden, filtro por pasanaku, agrupado por fecha y compartir | Ambos |
| `app/ayuda.tsx` | Preguntas frecuentes en acordeón, reclamos, términos y redes | Ambos |
| `app/reclamos.tsx` | Reclamos al organizador con seguimiento (enviado, en revisión, resuelto) | Ambos |
| `app/preferencias.tsx` | Recordatorios, días de anticipación, tamaño de letra, reducir animaciones | Ambos |
| `app/legal.tsx` | Términos, privacidad y acerca de con la versión | Ambos |

## Pantallas de la propuesta

### HU-01 Reglas del grupo y aceptación — `app/reglas-grupo-y-aceptacion.tsx`

**Qué muestra:** Reglas del grupo y estado de aceptación.

**Objetivo:** que nadie diga que no sabía.

```
┌──────────────────────────────┐
│ ← Reglas del grupo y aceptac │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** cada participante acepta las reglas → queda la fecha de aceptación.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intenta de nuevo.» |
| Regla incumplida | «Si cambian las reglas se vuelve a pedir aceptación.» |

### HU-02 Calendario de turnos — `app/calendario-turnos.tsx`

**Qué muestra:** Calendario con intercambio de turnos.

**Objetivo:** saber a quién le toca y cuándo.

```
┌──────────────────────────────┐
│ ← Calendario de turnos       │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** genero el calendario → cada ronda tiene fecha y un beneficiario.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intenta de nuevo.» |
| Regla incumplida | «Nadie recibe dos veces con un solo cupo.» |

### HU-03 Comprobante por aporte — `app/comprobante-aporte.tsx`

**Qué muestra:** Aportes de la ronda y compartir comprobante.

**Objetivo:** dejar respaldo de cada pago.

```
┌──────────────────────────────┐
│ ← Comprobante por aporte     │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** registro un aporte → se genera un comprobante para compartir.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intenta de nuevo.» |
| Regla incumplida | «No se registra dos veces el mismo aporte.» |

### HU-04 Historial de puntualidad — `app/historial-puntualidad.tsx`

**Qué muestra:** Ficha del participante.

**Objetivo:** decidir a quién aceptar en otra ronda.

```
┌──────────────────────────────┐
│ ← Historial de puntualidad   │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** abro a un participante → veo aportes a tiempo y atrasados.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intenta de nuevo.» |
| Regla incumplida | «Un aporte del día límite cuenta a tiempo.» |

### HU-05 Vista para cada miembro — `app/vista-miembro.tsx`

**Qué muestra:** Página de consulta del miembro.

**Objetivo:** dar transparencia sin dejar editar.

```
┌──────────────────────────────┐
│ ← Vista para cada miembro    │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** un miembro abre su enlace → ve su estado y el calendario en solo lectura.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intenta de nuevo.» |
| Regla incumplida | «El enlace no muestra teléfonos ajenos.» |
| Sin conexión | «Sin conexión. Se enviará cuando vuelva internet.» |

