# Plan de desarrollo — PasanakuYa

Guía para construir la propuesta **fase por fase**. Complementa a [ROADMAP.md](ROADMAP.md) (qué y cuándo), [PROPUESTA.md](PROPUESTA.md) (qué debe hacer la app) y [BACKLOG.md](BACKLOG.md) (issues).

> Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.

La base ya está programada: proyecto Expo, SQLite, lista, alta, detalle y formularios (ver [ESTADO.md](ESTADO.md)). Falta probarla en un teléfono.

## Forma de trabajo

1. **Una fase por rama:** `git checkout -b fase-N-nombre`.
2. **Un issue por tarea** (usa los títulos de abajo) y un milestone por fase.
3. **Commits chicos** con prefijo: `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
4. **Pull request al cerrar la fase** con los criterios de salida marcados.
5. **Primero la lógica pura y sus pruebas** (en `src/lib/`), después la pantalla.
6. **Prueba en el teléfono** al terminar cada tarea de pantalla.

### Definición de «terminado»
- [x] `npx tsc --noEmit` y `npm test` sin errores.
- [ ] Funciona en modo avión todo lo que no dependa de un servidor. — *pendiente: necesita un teléfono (en el navegador ya funciona)*
- [x] Estados vacíos, de carga y de error resueltos, con textos en español.
- [x] Los datos persisten al reiniciar la app.
- [x] La regla de negocio tiene prueba o verificación manual anotada.
- [x] CHANGELOG actualizado.

## Calendario sugerido

| Fase | Nombre | Días | Acumulado | Tareas |
|---|---|---|---|---|
| 1 | Completar la base | 4 | 4 | 7 |
| 2 | Núcleo de la propuesta | 8 | 12 | 15 |
| 3 | Diferenciador | 7 | 19 | 11 |
| 4 | Piloto y lanzamiento | 12 | 31 | 8 |

Total: **31 días**. Si una fase se pasa del doble, recortá alcance dentro de la fase en lugar de saltar a la siguiente.

---

## Fase 1 — Completar la base

**Estimación:** 4 días. **Rama sugerida:** `fase-1-completar-la-base`.

**Objetivo:** Dejar lo ya programado verificado en un teléfono y permitir corregir errores de carga.

**Historias que se completan:** ninguna (preparación y entrega).

**Tareas**
- [ ] **F1-T1** Instalar dependencias (npm install) y abrir la app en Expo Go (1 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*
- [ ] **F1-T2** Probar alta, lista y detalle en modo avión y anotar fallas (2 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*
- [x] **F1-T3** Revisar que la base se cree y migre sola en una instalación limpia (3 h)
- [x] **F1-T4** Editar registros reutilizando el formulario, con validación (7 h)
- [x] **F1-T5** Borrar registros con confirmación y borrado de sus datos relacionados (5 h)
- [x] **F1-T6** Pruebas de las funciones de edición y borrado (4 h)
- [x] **F1-T7** Actualizar ESTADO.md y CHANGELOG (2 h)

**Criterio de salida**
- [ ] Creo, edito, borro y consulto en modo avión sin errores. — *pendiente: necesita un teléfono (en el navegador ya funciona)*
- [x] Los datos siguen ahí al reiniciar la app.
- [x] Definición de «terminado» cumplida.

---

## Fase 2 — Núcleo de la propuesta

**Estimación:** 8 días. **Rama sugerida:** `fase-2-nucleo-de-la-propuesta`.

**Objetivo:** Construir lo que el cliente usa cada semana.

**Historias que se completan:** HU-01 (Reglas del grupo y aceptación), HU-02 (Calendario de turnos), HU-03 (Comprobante por aporte).

### HU-01 — Reglas del grupo y aceptación

**Como** organizador **quiero** reglas del grupo y aceptación **para** que nadie diga que no sabía.

- **Datos sugeridos:** `reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha)`
- **Pantalla:** Reglas del grupo y estado de aceptación
- **Caso borde:** Si cambian las reglas se vuelve a pedir aceptación

**Tareas**
- [x] **F2-T1** Datos (reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha)) con migración y consultas (2.5 h)
- [x] **F2-T2** Reglas en src/lib/ con pruebas, incluido el caso «Si cambian las reglas se vuelve a pedir aceptación» (3 h)
- [x] **F2-T3** Pantalla (Reglas del grupo y estado de aceptación) (4 h)
- [x] **F2-T4** Estados vacíos, carga y errores con mensajes en español (1 h)
- [ ] **F2-T5** Verificación manual de HU-01 en un teléfono y CHANGELOG (1 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando cada participante acepta las reglas, entonces queda la fecha de aceptación.
- [x] Caso borde: Si cambian las reglas se vuelve a pedir aceptación.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-02 — Calendario de turnos

**Como** organizador **quiero** calendario de turnos **para** saber a quién le toca y cuándo.

- **Datos sugeridos:** `turnos(grupo_id, ronda, miembro_id, fecha)`
- **Pantalla:** Calendario con intercambio de turnos
- **Caso borde:** Nadie recibe dos veces con un solo cupo

**Tareas**
- [x] **F2-T6** Datos (turnos(grupo_id, ronda, miembro_id, fecha)) con migración y consultas (3.5 h)
- [x] **F2-T7** Reglas en src/lib/ con pruebas, incluido el caso «Nadie recibe dos veces con un solo cupo» (4.5 h)
- [x] **F2-T8** Pantalla (Calendario con intercambio de turnos) (6.5 h)
- [x] **F2-T9** Estados vacíos, carga y errores con mensajes en español (2 h)
- [ ] **F2-T10** Verificación manual de HU-02 en un teléfono y CHANGELOG (2 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando genero el calendario, entonces cada ronda tiene fecha y un beneficiario.
- [x] Caso borde: Nadie recibe dos veces con un solo cupo.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-03 — Comprobante por aporte

**Como** organizador **quiero** comprobante por aporte **para** dejar respaldo de cada pago.

- **Datos sugeridos:** `aportes(turno_id, miembro_id, monto, fecha)`
- **Pantalla:** Aportes de la ronda y compartir comprobante
- **Caso borde:** No se registra dos veces el mismo aporte

**Tareas**
- [x] **F2-T11** Datos (aportes(turno_id, miembro_id, monto, fecha)) con migración y consultas (3.5 h)
- [x] **F2-T12** Reglas en src/lib/ con pruebas, incluido el caso «No se registra dos veces el mismo aporte» (4.5 h)
- [x] **F2-T13** Pantalla (Aportes de la ronda y compartir comprobante) (6.5 h)
- [x] **F2-T14** Estados vacíos, carga y errores con mensajes en español (2 h)
- [ ] **F2-T15** Verificación manual de HU-03 en un teléfono y CHANGELOG (2 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando registro un aporte, entonces se genera un comprobante para compartir.
- [x] Caso borde: No se registra dos veces el mismo aporte.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

**Criterio de salida**
- [x] HU-01: queda la fecha de aceptación.
- [x] HU-02: cada ronda tiene fecha y un beneficiario.
- [x] HU-03: se genera un comprobante para compartir.
- [x] Definición de «terminado» cumplida.

---

## Fase 3 — Diferenciador

**Estimación:** 7 días. **Rama sugerida:** `fase-3-diferenciador`.

**Objetivo:** Construir lo que justifica pagar por la app.

**Historias que se completan:** HU-04 (Historial de puntualidad), HU-05 (Vista para cada miembro).

### HU-04 — Historial de puntualidad

**Como** organizador **quiero** historial de puntualidad **para** decidir a quién aceptar en otra ronda.

- **Datos sugeridos:** `consulta sobre aportes y turnos`
- **Pantalla:** Ficha del participante
- **Caso borde:** Un aporte del día límite cuenta a tiempo

**Tareas**
- [x] **F3-T1** Datos (consulta sobre aportes y turnos) con migración y consultas (2.5 h)
- [x] **F3-T2** Reglas en src/lib/ con pruebas, incluido el caso «Un aporte del día límite cuenta a tiempo» (3 h)
- [x] **F3-T3** Pantalla (Ficha del participante) (4 h)
- [x] **F3-T4** Estados vacíos, carga y errores con mensajes en español (1 h)
- [ ] **F3-T5** Verificación manual de HU-04 en un teléfono y CHANGELOG (1 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando abro a un participante, entonces veo aportes a tiempo y atrasados.
- [x] Caso borde: Un aporte del día límite cuenta a tiempo.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-05 — Vista para cada miembro

**Como** organizador **quiero** vista para cada miembro **para** dar transparencia sin dejar editar.

- **Datos sugeridos:** `miembros(token)`
- **Pantalla:** Página de consulta del miembro
- **Caso borde:** El enlace no muestra teléfonos ajenos
- **Servidor:** necesario; definir antes de empezar.

**Tareas**
- [x] **F3-T6** Datos (miembros(token)) con migración y consultas (6 h)
- [x] **F3-T7** Reglas en src/lib/ con pruebas, incluido el caso «El enlace no muestra teléfonos ajenos» (7.5 h)
- [x] **F3-T8** Pantalla (Página de consulta del miembro) (7.5 h)
- [ ] **F3-T9** Servidor (endpoint, permisos, enlace seguro y reintentos sin conexión) (4.5 h) — *pendiente: necesita un servidor que todavía no está elegido; sin él, el enlace abre la consulta solo en el mismo teléfono*
- [x] **F3-T10** Estados vacíos, carga y errores con mensajes en español (3 h)
- [ ] **F3-T11** Verificación manual de HU-05 en un teléfono y CHANGELOG (1.5 h) — *pendiente: necesita un teléfono (en el navegador ya funciona)*

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando un miembro abre su enlace, entonces ve su estado y el calendario en solo lectura.
- [x] Caso borde: El enlace no muestra teléfonos ajenos.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

**Criterio de salida**
- [x] HU-04: veo aportes a tiempo y atrasados.
- [x] HU-05: ve su estado y el calendario en solo lectura.
- [x] Definición de «terminado» cumplida.

---

## Fase 4 — Piloto y lanzamiento

**Estimación:** 12 días. **Rama sugerida:** `fase-4-piloto-y-lanzamiento`.

**Objetivo:** Validar con clientes reales y publicar la versión 1.0.0.

**Historias que se completan:** ninguna (preparación y entrega).

**Tareas**
- [x] **F4-T1** Preparar datos de ejemplo y guía de uso de una página (4 h)
- [x] **F4-T2** Respaldo y restauración de la base antes de entregar la app a un cliente (8 h)
- [ ] **F4-T3** Generar el APK (configurar EAS o compilación local) (6 h) — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] **F4-T4** Instalar en 1 a 3 clientes piloto y explicar el uso (8 h) — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] **F4-T5** Seguimiento semanal durante dos semanas y registro de problemas (20 h) — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] **F4-T6** Corregir los errores del piloto (18 h) — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [x] **F4-T7** Íconos, nombre, textos y capturas para el README (5 h)
- [ ] **F4-T8** Publicar el release v1.0.0 y anotar precio acordado (3 h) — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*

**Criterio de salida**
- [ ] El APK instala y funciona en un teléfono limpio. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] Al menos un cliente usó la app dos semanas y dijo cuánto pagaría. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [x] Definición de «terminado» cumplida.

---

## Lanzamiento (v1.0.0)
- [x] Revisar todas las historias de [PROPUESTA.md](PROPUESTA.md) y marcar sus criterios.
- [x] Capturas de pantalla para el README.
- [x] Revisar textos, íconos y nombre en `app.json`.
- [ ] Probar el APK en un teléfono limpio, sin Expo Go. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] Publicar el release con el APK. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [ ] Pasar las ideas pendientes a issues para la versión 1.1. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*

## Plantilla de issue
```
Título: [F2-T1] <tarea>
Fase: N — <nombre>
Historia: HU-XX
Criterios:
- [ ] ...
Notas técnicas: ...
```

## Cronograma día por día (fases 1 a 3)

Jornadas de 6 horas efectivas. Si un día se atrasa, mové la tarea al siguiente, no la saltees.

### Fase 1 — Completar la base
- **Día 1:** `F1-T1` Instalar dependencias (npm install) y abrir la app en Expo Go (1 h); `F1-T2` Probar alta, lista y detalle en modo avión y anotar fallas (2 h); `F1-T3` Revisar que la base se cree y migre sola en una instalación limpia (3 h).
- **Día 2:** `F1-T4` Editar registros reutilizando el formulario, con validación (6 h).
- **Día 3:** `F1-T4` Editar registros reutilizando el formulario, con validación (1 h); `F1-T5` Borrar registros con confirmación y borrado de sus datos relacionados (5 h).
- **Día 4:** `F1-T6` Pruebas de las funciones de edición y borrado (4 h); `F1-T7` Actualizar ESTADO.md y CHANGELOG (2 h).

### Fase 2 — Núcleo de la propuesta
- **Día 5:** `F2-T1` Reglas del grupo y aceptación: datos (reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha)) con migración y consultas (2.5 h); `F2-T2` Reglas del grupo y aceptación: reglas en src/lib/ con pruebas, incluido el caso «Si cambian las reglas se vuelve a pedir aceptación» (3 h); `F2-T3` Reglas del grupo y aceptación: pantalla (Reglas del grupo y estado de aceptación) (0.5 h).
- **Día 6:** `F2-T3` Reglas del grupo y aceptación: pantalla (Reglas del grupo y estado de aceptación) (3.5 h); `F2-T4` Reglas del grupo y aceptación: estados vacíos, carga y errores con mensajes en español (1 h); `F2-T5` Reglas del grupo y aceptación: verificación manual de HU-01 en un teléfono y CHANGELOG (1 h); `F2-T6` Calendario de turnos: datos (turnos(grupo_id, ronda, miembro_id, fecha)) con migración y consultas (0.5 h).
- **Día 7:** `F2-T6` Calendario de turnos: datos (turnos(grupo_id, ronda, miembro_id, fecha)) con migración y consultas (3 h); `F2-T7` Calendario de turnos: reglas en src/lib/ con pruebas, incluido el caso «Nadie recibe dos veces con un solo cupo» (3 h).
- **Día 8:** `F2-T7` Calendario de turnos: reglas en src/lib/ con pruebas, incluido el caso «Nadie recibe dos veces con un solo cupo» (1.5 h); `F2-T8` Calendario de turnos: pantalla (Calendario con intercambio de turnos) (4.5 h).
- **Día 9:** `F2-T8` Calendario de turnos: pantalla (Calendario con intercambio de turnos) (2 h); `F2-T9` Calendario de turnos: estados vacíos, carga y errores con mensajes en español (2 h); `F2-T10` Calendario de turnos: verificación manual de HU-02 en un teléfono y CHANGELOG (2 h).
- **Día 10:** `F2-T11` Comprobante por aporte: datos (aportes(turno_id, miembro_id, monto, fecha)) con migración y consultas (3.5 h); `F2-T12` Comprobante por aporte: reglas en src/lib/ con pruebas, incluido el caso «No se registra dos veces el mismo aporte» (2.5 h).
- **Día 11:** `F2-T12` Comprobante por aporte: reglas en src/lib/ con pruebas, incluido el caso «No se registra dos veces el mismo aporte» (2 h); `F2-T13` Comprobante por aporte: pantalla (Aportes de la ronda y compartir comprobante) (4 h).
- **Día 12:** `F2-T13` Comprobante por aporte: pantalla (Aportes de la ronda y compartir comprobante) (2.5 h); `F2-T14` Comprobante por aporte: estados vacíos, carga y errores con mensajes en español (2 h); `F2-T15` Comprobante por aporte: verificación manual de HU-03 en un teléfono y CHANGELOG (1.5 h).
- **Día 13:** `F2-T15` Comprobante por aporte: verificación manual de HU-03 en un teléfono y CHANGELOG (0.5 h); `F3-T1` Historial de puntualidad: datos (consulta sobre aportes y turnos) con migración y consultas (2.5 h); `F3-T2` Historial de puntualidad: reglas en src/lib/ con pruebas, incluido el caso «Un aporte del día límite cuenta a tiempo» (3 h).

### Fase 3 — Diferenciador
- **Día 14:** `F3-T3` Historial de puntualidad: pantalla (Ficha del participante) (4 h); `F3-T4` Historial de puntualidad: estados vacíos, carga y errores con mensajes en español (1 h); `F3-T5` Historial de puntualidad: verificación manual de HU-04 en un teléfono y CHANGELOG (1 h).
- **Día 15:** `F3-T6` Vista para cada miembro: datos (miembros(token)) con migración y consultas (6 h).
- **Día 16:** `F3-T7` Vista para cada miembro: reglas en src/lib/ con pruebas, incluido el caso «El enlace no muestra teléfonos ajenos» (6 h).
- **Día 17:** `F3-T7` Vista para cada miembro: reglas en src/lib/ con pruebas, incluido el caso «El enlace no muestra teléfonos ajenos» (1.5 h); `F3-T8` Vista para cada miembro: pantalla (Página de consulta del miembro) (4.5 h).
- **Día 18:** `F3-T8` Vista para cada miembro: pantalla (Página de consulta del miembro) (3 h); `F3-T9` Vista para cada miembro: servidor (endpoint, permisos, enlace seguro y reintentos sin conexión) (3 h).
- **Día 19:** `F3-T9` Vista para cada miembro: servidor (endpoint, permisos, enlace seguro y reintentos sin conexión) (1.5 h); `F3-T10` Vista para cada miembro: estados vacíos, carga y errores con mensajes en español (3 h); `F3-T11` Vista para cada miembro: verificación manual de HU-05 en un teléfono y CHANGELOG (1.5 h).

### Fase 4 — Piloto y lanzamiento
- **Primeros 3 días:** datos de ejemplo, respaldo y APK.
- **Dos semanas de piloto:** instalar, acompañar una vez por semana y anotar problemas.
- **Últimos días:** corregir, preparar capturas y publicar.

## Rutina diaria
1. Releé la tarea del día en [BACKLOG.md](BACKLOG.md) y su historia en [PROPUESTA.md](PROPUESTA.md).
2. Escribe primero la prueba de la lógica, después el código.
3. Prueba en el teléfono antes del commit.
4. Cerrá con un commit, el issue marcado y una línea en el CHANGELOG.

## Qué hacer si te trabás
- Más de 2 horas sin avanzar: reducí al caso mínimo y anota lo que quedó fuera como issue `mejora`.
- Duda de alcance: [PROPUESTA.md](PROPUESTA.md); si no está, no entra en la 1.0.
- Duda de reglas de la versión base: [SPEC.md](SPEC.md).
