# Backlog de issues — PasanakuYa

> Lista para pasar a GitHub Issues. Se crea de una vez con [crear-issues.sh](crear-issues.sh).

## 1. Milestones

| Milestone | Días | Tareas | Horas |
|---|---|---|---|
| Fase 1 — Completar la base | 4 | 7 | 24 |
| Fase 2 — Núcleo de la propuesta | 8 | 15 | 48.5 |
| Fase 3 — Diferenciador | 7 | 11 | 41.5 |
| Fase 4 — Piloto y lanzamiento | 12 | 8 | 72 |

Total: **41 tareas**, ~186 horas.

## 2. Etiquetas

| Etiqueta | Uso |
|---|---|
| ui | Pantallas y componentes |
| datos | Tablas, consultas y migraciones |
| lógica | Reglas y cálculos |
| pruebas | Pruebas automáticas y manuales |
| integración | Servidor, cámara, PDF, compartir |
| tarea | Otras tareas |
| bug | Errores |
| mejora | Ideas para 1.1 |

## 3. Issues

### Fase 1 — Completar la base

| ID | Título | Historia | Etiqueta | Prioridad | Horas |
|---|---|---|---|---|---|
| `F1-T1` | Instalar dependencias (npm install) y abrir la app en Expo Go | — | tarea | Alta | 1 |
| `F1-T2` | Probar alta, lista y detalle en modo avión y anotar fallas | — | pruebas | Alta | 2 |
| `F1-T3` | Revisar que la base se cree y migre sola en una instalación limpia | — | datos | Alta | 3 |
| `F1-T4` | Editar registros reutilizando el formulario, con validación | — | ui | Alta | 7 |
| `F1-T5` | Borrar registros con confirmación y borrado de sus datos relacionados | — | datos | Alta | 5 |
| `F1-T6` | Pruebas de las funciones de edición y borrado | — | pruebas | Media | 4 |
| `F1-T7` | Actualizar ESTADO.md y CHANGELOG | — | tarea | Baja | 2 |

### Fase 2 — Núcleo de la propuesta

| ID | Título | Historia | Etiqueta | Prioridad | Horas |
|---|---|---|---|---|---|
| `F2-T1` | Reglas del grupo y aceptación: datos (reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha)) con migración y consultas | HU-01 | datos | Alta | 2.5 |
| `F2-T2` | Reglas del grupo y aceptación: reglas en src/lib/ con pruebas, incluido el caso «Si cambian las reglas se vuelve a pedir aceptación» | HU-01 | lógica | Alta | 3 |
| `F2-T3` | Reglas del grupo y aceptación: pantalla (Reglas del grupo y estado de aceptación) | HU-01 | ui | Alta | 4 |
| `F2-T4` | Reglas del grupo y aceptación: estados vacíos, carga y errores con mensajes en español | HU-01 | ui | Media | 1 |
| `F2-T5` | Reglas del grupo y aceptación: verificación manual de HU-01 en un teléfono y CHANGELOG | HU-01 | pruebas | Media | 1 |
| `F2-T6` | Calendario de turnos: datos (turnos(grupo_id, ronda, miembro_id, fecha)) con migración y consultas | HU-02 | datos | Alta | 3.5 |
| `F2-T7` | Calendario de turnos: reglas en src/lib/ con pruebas, incluido el caso «Nadie recibe dos veces con un solo cupo» | HU-02 | lógica | Alta | 4.5 |
| `F2-T8` | Calendario de turnos: pantalla (Calendario con intercambio de turnos) | HU-02 | ui | Alta | 6.5 |
| `F2-T9` | Calendario de turnos: estados vacíos, carga y errores con mensajes en español | HU-02 | ui | Media | 2 |
| `F2-T10` | Calendario de turnos: verificación manual de HU-02 en un teléfono y CHANGELOG | HU-02 | pruebas | Media | 2 |
| `F2-T11` | Comprobante por aporte: datos (aportes(turno_id, miembro_id, monto, fecha)) con migración y consultas | HU-03 | datos | Alta | 3.5 |
| `F2-T12` | Comprobante por aporte: reglas en src/lib/ con pruebas, incluido el caso «No se registra dos veces el mismo aporte» | HU-03 | lógica | Alta | 4.5 |
| `F2-T13` | Comprobante por aporte: pantalla (Aportes de la ronda y compartir comprobante) | HU-03 | ui | Alta | 6.5 |
| `F2-T14` | Comprobante por aporte: estados vacíos, carga y errores con mensajes en español | HU-03 | ui | Media | 2 |
| `F2-T15` | Comprobante por aporte: verificación manual de HU-03 en un teléfono y CHANGELOG | HU-03 | pruebas | Media | 2 |

### Fase 3 — Diferenciador

| ID | Título | Historia | Etiqueta | Prioridad | Horas |
|---|---|---|---|---|---|
| `F3-T1` | Historial de puntualidad: datos (consulta sobre aportes y turnos) con migración y consultas | HU-04 | datos | Alta | 2.5 |
| `F3-T2` | Historial de puntualidad: reglas en src/lib/ con pruebas, incluido el caso «Un aporte del día límite cuenta a tiempo» | HU-04 | lógica | Alta | 3 |
| `F3-T3` | Historial de puntualidad: pantalla (Ficha del participante) | HU-04 | ui | Alta | 4 |
| `F3-T4` | Historial de puntualidad: estados vacíos, carga y errores con mensajes en español | HU-04 | ui | Media | 1 |
| `F3-T5` | Historial de puntualidad: verificación manual de HU-04 en un teléfono y CHANGELOG | HU-04 | pruebas | Media | 1 |
| `F3-T6` | Vista para cada miembro: datos (miembros(token)) con migración y consultas | HU-05 | datos | Alta | 6 |
| `F3-T7` | Vista para cada miembro: reglas en src/lib/ con pruebas, incluido el caso «El enlace no muestra teléfonos ajenos» | HU-05 | lógica | Alta | 7.5 |
| `F3-T8` | Vista para cada miembro: pantalla (Página de consulta del miembro) | HU-05 | ui | Alta | 7.5 |
| `F3-T9` | Vista para cada miembro: servidor (endpoint, permisos, enlace seguro y reintentos sin conexión) | HU-05 | integración | Alta | 4.5 |
| `F3-T10` | Vista para cada miembro: estados vacíos, carga y errores con mensajes en español | HU-05 | ui | Media | 3 |
| `F3-T11` | Vista para cada miembro: verificación manual de HU-05 en un teléfono y CHANGELOG | HU-05 | pruebas | Media | 1.5 |

### Fase 4 — Piloto y lanzamiento

| ID | Título | Historia | Etiqueta | Prioridad | Horas |
|---|---|---|---|---|---|
| `F4-T1` | Preparar datos de ejemplo y guía de uso de una página | — | tarea | Media | 4 |
| `F4-T2` | Respaldo y restauración de la base antes de entregar la app a un cliente | — | datos | Alta | 8 |
| `F4-T3` | Generar el APK (configurar EAS o compilación local) | — | tarea | Alta | 6 |
| `F4-T4` | Instalar en 1 a 3 clientes piloto y explicar el uso | — | tarea | Alta | 8 |
| `F4-T5` | Seguimiento semanal durante dos semanas y registro de problemas | — | pruebas | Alta | 20 |
| `F4-T6` | Corregir los errores del piloto | — | tarea | Alta | 18 |
| `F4-T7` | Íconos, nombre, textos y capturas para el README | — | ui | Media | 5 |
| `F4-T8` | Publicar el release v1.0.0 y anotar precio acordado | — | tarea | Alta | 3 |

## 4. Trazabilidad

| Historia | Función | Tareas |
|---|---|---|
| HU-01 | Reglas del grupo y aceptación | F2-T1, F2-T2, F2-T3, F2-T4, F2-T5 |
| HU-02 | Calendario de turnos | F2-T6, F2-T7, F2-T8, F2-T9, F2-T10 |
| HU-03 | Comprobante por aporte | F2-T11, F2-T12, F2-T13, F2-T14, F2-T15 |
| HU-04 | Historial de puntualidad | F3-T1, F3-T2, F3-T3, F3-T4, F3-T5 |
| HU-05 | Vista para cada miembro | F3-T6, F3-T7, F3-T8, F3-T9, F3-T10, F3-T11 |
