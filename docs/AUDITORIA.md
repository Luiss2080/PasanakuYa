# Auditoría de PasanakuYa (tercera vuelta)

Revisión hecha leyendo el código de `app/` y `src/`, los documentos de `docs/` y comparando con las capturas de CrucePass (`C:\laragon\www\CrucePass\docs\capturas\app\`). La app no tiene servidor: todo vive en SQLite en el teléfono, así que no aplica la revisión de rutas, CORS ni límites de intentos en un servidor.

## 1. Hallazgos

| # | Área | Hallazgo | Gravedad | Arreglo |
|---|---|---|---|---|
| 1 | Apariencia | No hay tema oscuro: `darkMode: 'class'` está en `tailwind.config.js` pero no hay paleta oscura, variantes `dark:` ni opción en Preferencias. | Alta | Paleta oscura en `tailwind.config.js` (`src/ui/paletas.js`), variantes `dark:` en todas las pantallas, colores sueltos con `usePaleta()` y opción Claro / Oscuro / Sistema guardada en la cuenta. |
| 2 | Validaciones | El registro muestra un solo error por vez: corriges uno, tocas «Crear cuenta» y aparece el siguiente. | Alta | `validarRegistro()` en `src/lib/registro.ts` devuelve todos los errores a la vez y cada uno se ve junto a su campo. |
| 3 | Privacidad (SPEC §8, PROPUESTA §9) | «Datos personales mínimos y borrables»: no hay forma de borrar la cuenta ni sus datos. | Alta | «Borrar mi cuenta» en Ajustes con contraseña y confirmación: el organizador borra sus pasanakus y los accesos que creó; el participante borra su acceso y sus reclamos. |
| 4 | Rendimiento (SPEC §8, PRUEBAS) | «Listas fluidas con 1.000 registros»: Pasanakus, Personas, Historial y Cobrar pintan todas las filas de una vez. | Media | Las listas largas se pintan por tramos (`useTramos`, 30 filas y «Ver más» al llegar al final) con prueba de la lógica. |
| 5 | Consistencia | Archivos de más de 300 líneas: `src/db/consultas.ts` (595), `app/index.tsx` (563), `src/lib/pasanaku.ts` (433), `app/reclamos.tsx` (419). | Media | Se parten por tema sin cambiar las importaciones (los archivos originales reexportan). |
| 6 | Configuración | `app.json` tiene `userInterfaceStyle: "light"`: en el teléfono la opción «Sistema» nunca vería el modo oscuro. | Media | `userInterfaceStyle: "automatic"`. |
| 7 | Notificaciones | No hay `setNotificationHandler`: con la app abierta, el teléfono no muestra el recordatorio. | Baja | Se configura al cargar el servicio de recordatorios (solo en el teléfono). |
| 8 | Notificaciones | En el navegador no se programan notificaciones locales (expo-notifications no lo permite en web). | Baja | Limitación documentada en Preferencias, README y ESTADO; en el teléfono sí se programan. |
| 9 | Enlace de consulta (HU-05) | Sin servidor, el enlace `pasanakuya://consulta/<código>` solo abre la app en el mismo teléfono donde están los datos. | Media | Limitación documentada en la ficha del participante, README y ESTADO; el servidor queda fuera (decisión del usuario, F3-T9). |
| 10 | Respaldo | El respaldo no se había probado de punta a punta con un archivo real. | Media | Probado en el navegador: se descarga el JSON y se restaura eligiendo ese archivo con expo-document-picker. |
| 11 | Comprobante | El PDF del comprobante no se había probado. Al probarlo: en el navegador `expo-print` solo llama a `window.print()` e imprimía la pantalla de la app, no el comprobante. | Media | En web el comprobante se carga en un marco oculto y se imprime ese marco (`src/lib/archivos.ts`); probado y renderizado a PDF con Chrome. En el teléfono genera el PDF y lo comparte. |
| 12 | Docs | ESTADO.md da como pendiente «formularios en dos columnas en tablet» (ya hecho con `FilaCampos`); PLANNING, PROPUESTA y PRUEBAS tienen todo sin marcar. | Baja | Docs al día y cada ítem marcado en su documento. |
| 13 | Accesibilidad | Botones táctiles con `accessibilityRole` y etiqueta; `Pulsa` y los campos cumplen 44 px. El texto escala con «Tamaño de letra» en toda la app porque todos los textos usan `src/components/Texto.tsx`. | — | Sin cambios; se revisó el contraste del tema oscuro (texto `#E2E8F0` sobre `#1A1530`). |
| 14 | SQLiteProvider | `onInit={prepararBase}` es una función de módulo y `databaseName` una constante: estables entre renders. | — | Verificado en el navegador cambiando tema y letra: la pantalla no vuelve al Inicio. |
| 15 | Pruebas | Sin prueba: validación del registro, borrado de cuenta, tramos de listas, preferencia de tema. | Media | Pruebas nuevas en `src/lib/__tests__/`. |
| 17 | Diálogos | Al probar «Borrar mi cuenta»: un diálogo de confirmación abierto desde una hoja quedaba detrás de la hoja en el navegador (los modales se apilan en el orden en que se montan). | Media | Los diálogos y la hoja de opciones se montan solo al abrirse, así quedan encima; la confirmación de borrar la cuenta va dentro de su hoja. |
| 16 | Comparación con CrucePass | CrucePass tiene preferencia de tema en «Mi cuenta → Preferencias»; PasanakuYa tenía el resto (cabecera con imagen, hoja montada, barra con botón central, diálogos propios, toast, estados vacíos ilustrados, redes con íconos reales). | Alta (cubierto por el 1) | Tema oscuro. |

Resumen: 17 hallazgos (4 altos contando el de CrucePass, 8 medios, 3 bajos y 2 sin problema). Todos los altos, medios y bajos están arreglados o, si dependen de un teléfono o un servidor, documentados.

## 2. Cumplimiento de documentos

Estados: **hecho** (ya estaba), **hecho ahora** (en esta vuelta), **imposible sin teléfono o servidor externo** y **decisión del usuario** (APK, piloto con clientes, release y precio). Cada ítem quedó marcado también en su documento original.

| Documento | Ítem | Estado | Dónde está / prueba |
|---|---|---|---|
| ROADMAP F1 | Instalar dependencias y abrir la app en Expo Go | hecho (navegador); Expo Go: imposible sin teléfono o servidor externo | `npm install`, `npx expo start --web` |
| ROADMAP F1 | Probar alta, lista y detalle en modo avión | hecho en navegador sin red (la app no usa red); teléfono: imposible sin teléfono o servidor externo | SQLite local en `src/db/` |
| ROADMAP F1 | La base se crea y migra sola en una instalación limpia | hecho ahora | `src/db/index.ts` · prueba `instalacion.test.ts` |
| ROADMAP F1 | Editar registros reutilizando el formulario, con validación | hecho | `app/pasanaku-form.tsx`, `app/participantes/[grupoId].tsx` · `formularios.ts` |
| ROADMAP F1 | Borrar registros con confirmación y sus datos relacionados | hecho | `borrarGrupo`, `borrarParticipante` en `src/db/consultas.ts`; confirmación en `app/pasanaku/[id].tsx` |
| ROADMAP F1 | Pruebas de edición y borrado | hecho ahora | `edicionBorrado.test.ts` |
| ROADMAP F1 | Actualizar ESTADO.md y CHANGELOG | hecho ahora | `docs/ESTADO.md`, `CHANGELOG.md` |
| ROADMAP F1 salida | Creo, edito, borro y consulto en modo avión; los datos siguen al reiniciar | hecho en navegador (recarga conserva la base); teléfono: imposible sin teléfono o servidor externo | e2e del navegador (respaldo, cuentas) · pruebas con base real |
| ROADMAP F2 / HU-01 | Reglas del grupo y estado de aceptación | hecho | `app/reglas/[grupoId].tsx`, `src/db/rondas.ts` (`guardarReglas`, `aceptarReglas`) |
| ROADMAP F2 / HU-02 | Calendario con intercambio de turnos | hecho | `app/calendario/[grupoId].tsx`, `guardarCalendario`, `intercambiarTurnos`, ruleta `RuletaSorteo.tsx` |
| ROADMAP F2 / HU-03 | Aportes de la ronda y compartir comprobante | hecho | `app/ronda/[id].tsx`, `app/comprobante/[id].tsx`, `registrarAporte` |
| ROADMAP F3 / HU-04 | Ficha del participante | hecho | `app/participante/[id].tsx`, `fichaParticipante` en `src/db/personas.ts` |
| ROADMAP F3 / HU-05 | Página de consulta del miembro | hecho (sin servidor: solo en el mismo teléfono) | `app/consulta/[token].tsx`, `app/mi/[id].tsx`, `src/components/VistaMiembro.tsx` |
| ROADMAP F4 | Datos de ejemplo y guía de uso de una página | hecho | `src/db/demo.ts`, `docs/CREDENCIALES.md`, `app/ayuda.tsx`, bienvenida de 3 pasos |
| ROADMAP F4 | Respaldo y restauración antes de entregar | hecho (probado de punta a punta ahora) | `app/respaldo.tsx`, `src/lib/respaldo.ts` · `respaldo.test.ts` · e2e del navegador |
| ROADMAP F4 | Generar el APK | decisión del usuario (Gradle/EAS los corre el usuario) | `eas.json`, script `build:apk` |
| ROADMAP F4 | Instalar en 1 a 3 clientes piloto, seguimiento de dos semanas y corregir errores del piloto | decisión del usuario / imposible sin teléfono o servidor externo | — |
| ROADMAP F4 | Íconos, nombre, textos y capturas para el README | hecho | `assets/images/marca/`, `app.json`, `README.md` |
| ROADMAP F4 | Publicar el release v1.0.0 y anotar precio | decisión del usuario | — |
| ROADMAP riesgos | Un enlace compartido expone datos: tokens largos, con vencimiento y sin datos de terceros | hecho | `generarToken` (24 caracteres), `DIAS_ENLACE = 90`, `vistaMiembro` · `migraciones.test.ts`, `pasanaku.test.ts` |
| ROADMAP riesgos | Se pierden los datos si se daña el teléfono: respaldo | hecho | `app/respaldo.tsx` |
| BACKLOG / PLANNING | `F1-T1` Instalar y abrir en Expo Go | hecho (navegador); Expo Go: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F1-T2` Probar en modo avión | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F1-T3` Base creada y migrada en instalación limpia | hecho ahora | `instalacion.test.ts` |
| BACKLOG / PLANNING | `F1-T4` Editar reutilizando el formulario | hecho | `app/pasanaku-form.tsx` |
| BACKLOG / PLANNING | `F1-T5` Borrar con confirmación y datos relacionados | hecho | `borrarGrupo` (transacción) · `edicionBorrado.test.ts` |
| BACKLOG / PLANNING | `F1-T6` Pruebas de edición y borrado | hecho ahora | `edicionBorrado.test.ts` |
| BACKLOG / PLANNING | `F1-T7` ESTADO.md y CHANGELOG | hecho ahora | `docs/ESTADO.md`, `CHANGELOG.md` |
| BACKLOG / PLANNING | `F2-T1` Datos reglas y aceptaciones con migración | hecho | migración v2 en `src/db/schema.ts` |
| BACKLOG / PLANNING | `F2-T2` Reglas en src/lib con prueba RP-01 | hecho | `siguienteVersion`, `necesitaAceptar` · `pasanaku.test.ts` «reglas (RP-01)» |
| BACKLOG / PLANNING | `F2-T3` Pantalla de reglas y aceptación | hecho | `app/reglas/[grupoId].tsx` |
| BACKLOG / PLANNING | `F2-T4` Estados vacío, carga y error en reglas | hecho | `Aviso`, `Cargando` en `app/reglas/[grupoId].tsx` |
| BACKLOG / PLANNING | `F2-T5` Verificación manual HU-01 en teléfono | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F2-T6` Datos de turnos (tabla rondas) | hecho | `rondas` en `schema.ts` (equivale a `turnos`) |
| BACKLOG / PLANNING | `F2-T7` Reglas del calendario con prueba RP-02 | hecho | `validarCalendario`, `validarEntrega` · «calendario (RP-02)», «entrega del pozo (RP-02)» |
| BACKLOG / PLANNING | `F2-T8` Pantalla de calendario con intercambio | hecho | `app/calendario/[grupoId].tsx` |
| BACKLOG / PLANNING | `F2-T9` Estados vacío, carga y error en calendario | hecho | `app/calendario/[grupoId].tsx` |
| BACKLOG / PLANNING | `F2-T10` Verificación manual HU-02 en teléfono | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F2-T11` Datos de aportes con migración | hecho | `aportes` + índice único `idx_aporte_unico` |
| BACKLOG / PLANNING | `F2-T12` Reglas de aportes con prueba RP-03 | hecho | `validarAporte` · «aportes (RP-03 y RP-04)» |
| BACKLOG / PLANNING | `F2-T13` Pantalla de aportes y compartir comprobante | hecho | `app/ronda/[id].tsx`, `app/comprobante/[id].tsx` · PDF probado ahora |
| BACKLOG / PLANNING | `F2-T14` Estados vacío, carga y error en aportes | hecho | `app/ronda/[id].tsx` |
| BACKLOG / PLANNING | `F2-T15` Verificación manual HU-03 en teléfono | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F3-T1` Consulta de puntualidad | hecho | `fichaParticipante`, `listarPersonas` en `src/db/personas.ts` |
| BACKLOG / PLANNING | `F3-T2` Reglas de puntualidad con prueba RP-04 | hecho | `esPuntual`, `puntualidad` · «puntualidad (HU-04)», «el día límite cuenta a tiempo» |
| BACKLOG / PLANNING | `F3-T3` Pantalla ficha del participante | hecho | `app/participante/[id].tsx`, `app/personas.tsx` |
| BACKLOG / PLANNING | `F3-T4` Estados vacío, carga y error en la ficha | hecho | `app/participante/[id].tsx` |
| BACKLOG / PLANNING | `F3-T5` Verificación manual HU-04 en teléfono | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F3-T6` Datos miembros(token) con migración | hecho | `participantes.token`, `token_creado` (migraciones v2 y v4) |
| BACKLOG / PLANNING | `F3-T7` Reglas de la vista con prueba RP-05 | hecho | `vistaMiembro` en `src/lib/miembro.ts` · «el enlace no muestra teléfonos ajenos» |
| BACKLOG / PLANNING | `F3-T8` Página de consulta del miembro | hecho | `app/consulta/[token].tsx` |
| BACKLOG / PLANNING | `F3-T9` Servidor (endpoint, permisos, enlace seguro, reintentos) | imposible sin teléfono o servidor externo y decisión del usuario (PROPUESTA §8: servidor no elegido) | Limitación avisada en la ficha, README y ESTADO |
| BACKLOG / PLANNING | `F3-T10` Estados vacío, carga y error en la consulta | hecho | `app/consulta/[token].tsx` (enlace vencido o inválido) |
| BACKLOG / PLANNING | `F3-T11` Verificación manual HU-05 en teléfono | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| BACKLOG / PLANNING | `F4-T1` Datos de ejemplo y guía | hecho | `src/db/demo.ts`, `docs/CREDENCIALES.md` |
| BACKLOG / PLANNING | `F4-T2` Respaldo y restauración | hecho | `app/respaldo.tsx` · e2e con archivo real |
| BACKLOG / PLANNING | `F4-T3` Generar el APK | decisión del usuario | `eas.json` |
| BACKLOG / PLANNING | `F4-T4` Instalar en clientes piloto | decisión del usuario | — |
| BACKLOG / PLANNING | `F4-T5` Seguimiento semanal del piloto | decisión del usuario | — |
| BACKLOG / PLANNING | `F4-T6` Corregir errores del piloto | decisión del usuario | — |
| BACKLOG / PLANNING | `F4-T7` Íconos, nombre, textos y capturas | hecho | `assets/images/`, `README.md` |
| BACKLOG / PLANNING | `F4-T8` Release v1.0.0 y precio | decisión del usuario | — |
| SPEC §3 | RB-01 Nada se guarda sin campos obligatorios | hecho | `validarGrupo`, `validarParticipante`, `validarRegistro`, `validarReclamo` · pruebas «formularios», `registro.test.ts` |
| SPEC §3 | RB-02 Montos ≥ 0 en bolivianos | hecho | `validarGrupo` (monto), `formatearMonto` · `format.test.ts` |
| SPEC §3 | RB-03 Fechas ISO guardadas y mostradas en formato local | hecho | `src/lib/fechas.ts` · `fechas.test.ts` |
| SPEC §3 | RB-04 Borrar o anular pide confirmación | hecho | `confirmar` en pasanaku, participantes, aporte, reclamos; `BorrarCuenta.tsx` |
| SPEC §3 | RB-05 Totales y saldos calculados desde los movimientos | hecho | `resumenGrupo`, `deudas`, `totales` · «resumen y deudas» |
| SPEC §3 | RP-01 Si cambian las reglas se vuelve a pedir aceptación | hecho | `necesitaAceptar` · «pide aceptar de nuevo…» |
| SPEC §3 | RP-02 Nadie recibe dos veces con un solo cupo | hecho | `validarCalendario`, `validarEntrega` · «nadie recibe dos veces…» |
| SPEC §3 | RP-03 No se registra dos veces el mismo aporte | hecho | `validarAporte` + índice único · «no se registra dos veces…» |
| SPEC §3 | RP-04 Un aporte del día límite cuenta a tiempo | hecho | `esPuntual` · «el día límite cuenta a tiempo» |
| SPEC §3 | RP-05 El enlace no muestra teléfonos ajenos | hecho | `vistaMiembro` · «el enlace no muestra teléfonos ajenos» |
| SPEC §4 / PROPUESTA §4 | HU-01: flujo principal, caso borde, persistencia y validación | hecho | ver filas del BACKLOG; persistencia por SQLite (`respaldo.test.ts`, e2e) |
| SPEC §4 / PROPUESTA §4 | HU-02: flujo principal, caso borde, persistencia y validación | hecho | ver filas del BACKLOG; persistencia por SQLite (`respaldo.test.ts`, e2e) |
| SPEC §4 / PROPUESTA §4 | HU-03: flujo principal, caso borde, persistencia y validación | hecho | ver filas del BACKLOG; persistencia por SQLite (`respaldo.test.ts`, e2e) |
| SPEC §4 / PROPUESTA §4 | HU-04: flujo principal, caso borde, persistencia y validación | hecho | ver filas del BACKLOG; persistencia por SQLite (`respaldo.test.ts`, e2e) |
| SPEC §4 / PROPUESTA §4 | HU-05: flujo principal, caso borde, persistencia y validación | hecho (sin servidor, solo en el mismo teléfono) | ver filas del BACKLOG; persistencia por SQLite (`respaldo.test.ts`, e2e) |
| SPEC §5 | Pantallas (lista, alta, detalle y las 5 de la propuesta) | hecho | `app/pasanakus.tsx`, `app/pasanaku-form.tsx`, `app/pasanaku/[id].tsx` y las de cada HU |
| SPEC §7 | Base vacía en el primer uso | hecho | cuenta `elena` y estados vacíos ilustrados (`Aviso`) |
| SPEC §7 | Nombres repetidos, textos largos y caracteres especiales | hecho | `validarParticipante` (nombres usados), `numberOfLines`, consultas con parámetros, `escapar` en el PDF |
| SPEC §7 | Permiso de avisos o fotos denegado | hecho (teléfono: imposible sin teléfono o servidor externo) | `programarRecordatorios` devuelve `sin_permiso` y Preferencias lo explica; la galería avisa si falla |
| SPEC §7 | La app se cierra en medio de un guardado | hecho | escrituras en `withTransactionAsync` |
| SPEC §7 | Cambio de fecha o zona horaria | hecho | fechas AAAA-MM-DD locales (`hoyISO`), sin horas en las reglas |
| SPEC §8 / PROPUESTA §7 | Uso sin conexión | hecho | sin red: todo en SQLite |
| SPEC §8 / PROPUESTA §7 | Textos en español (en tú) | hecho | toda la app |
| SPEC §8 / PROPUESTA §7 | Listas fluidas con 1.000 registros | hecho ahora (falta medir en teléfono) | `useTramos` en Pasanakus, Personas, Historial y Cobrar · `tramos.test.ts` |
| SPEC §8 / PROPUESTA §7 | Botones de 44 puntos y buen contraste | hecho (tema oscuro revisado ahora) | `Pulsa`, `Campo`, paleta `noche-*` |
| SPEC §8 / PROPUESTA §7 | Datos personales mínimos y borrables | hecho ahora | «Borrar mi cuenta» · `borrarCuenta.test.ts` |
| SPEC §10 | Historias aceptadas; tsc y tests sin errores; respaldo probado | hecho | `npx tsc --noEmit`, `npx jest`, e2e |
| SPEC §10 | APK probado en teléfono limpio y en modo avión; piloto de dos semanas | imposible sin teléfono o servidor externo / decisión del usuario | — |
| SPEC §12 | Mensajes estándar (guardado, error, campo vacío, borrado, RP-01 a RP-05) | hecho | `MENSAJES` en `pasanaku.ts`; «Guardado correctamente.», «No se pudo guardar. Intenta de nuevo.», «Completa este campo», «¿Seguro que quieres borrarlo?…» |
| PANTALLAS | Encabezado con título y volver; botón principal abajo; cargando, vacío con acción y error con «Reintentar»; confirmación al borrar | hecho | `EncabezadoApp`, `Pantalla` (pie), `Cargando`, `Aviso`, `useDialogos` |
| PANTALLAS | Estados de HU-01 a HU-05 (cargando, vacío, éxito, error, regla incumplida) | hecho | mensajes `MENSAJES.RP0x` visibles en cada pantalla |
| PANTALLAS | HU-05 «Sin conexión. Se enviará cuando vuelva internet.» | no aplica sin servidor (imposible sin teléfono o servidor externo) | `app/consulta/[token].tsx` funciona sin red |
| PANTALLAS | Pantallas de la segunda vuelta (bienvenida, avisos, estadísticas, historial, ayuda, reclamos, preferencias, legal) | hecho | `app/*.tsx` |
| PRUEBAS | CB-01 | hecho ahora | `instalacion.test.ts` |
| PRUEBAS | CB-02 | hecho | validaciones con pruebas |
| PRUEBAS | CB-03 | hecho | SQLite persistente; e2e recarga |
| PRUEBAS | CB-04 | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | CB-05 | hecho | `resumenGrupo` · «calcula el resumen» |
| PRUEBAS | CP-01a/b/c (caso correcto, borde y persistencia) | hecho | pruebas de `pasanaku.test.ts` y base real |
| PRUEBAS | CP-01d (modo avión / sin conexión y reconectar) | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | CP-02a/b/c (caso correcto, borde y persistencia) | hecho | pruebas de `pasanaku.test.ts` y base real |
| PRUEBAS | CP-02d (modo avión / sin conexión y reconectar) | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | CP-03a/b/c (caso correcto, borde y persistencia) | hecho | pruebas de `pasanaku.test.ts` y base real |
| PRUEBAS | CP-03d (modo avión / sin conexión y reconectar) | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | CP-04a/b/c (caso correcto, borde y persistencia) | hecho | pruebas de `pasanaku.test.ts` y base real |
| PRUEBAS | CP-04d (modo avión / sin conexión y reconectar) | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | CP-05a/b/c (caso correcto, borde y persistencia) | hecho | pruebas de `pasanaku.test.ts` y base real |
| PRUEBAS | CP-05d (modo avión / sin conexión y reconectar) | hecho en navegador; teléfono: imposible sin teléfono o servidor externo | — |
| PRUEBAS | Denegar cada permiso y ver alternativa | hecho en el código; verlo en teléfono: imposible sin teléfono o servidor externo | Preferencias (notificaciones), Ajustes (galería) |
| PRUEBAS | Llenar 1.000 registros y revisar que las listas sigan fluidas | hecho ahora (lógica); medir en teléfono: imposible sin teléfono o servidor externo | `tramos.test.ts`, `useTramos` |
| PRUEBAS | Actualizar desde la versión anterior sin perder datos | hecho ahora | `instalacion.test.ts` |
| PRUEBAS | Lista antes de publicar: casos en Android real; respaldo probado; textos revisados | respaldo y textos: hecho; Android real: imposible sin teléfono o servidor externo | — |
| DATOS | Convenciones: ids, fechas ISO, REAL redondeado, migraciones al final, foreign_keys ON, transacciones, parámetros | hecho | `src/db/schema.ts`, `src/db/index.ts` |
| DATOS | Tablas reglas, aceptaciones, turnos (= rondas), columnas de aportes, miembros (= participantes.token) | hecho | migraciones v2 a v4 |
| DATOS | Integridad RP-01 a RP-05 en src/lib y en la base | hecho | índices únicos `idx_aporte_unico`, `UNIQUE (grupo_id, version)`, `UNIQUE (participante_id, regla_id)` |
| DATOS | Índices por _id y fechas | hecho | `idx_*` en migración v2 y v3 |
| DATOS | Exportar todas las tablas con fecha y restaurar en instalación limpia; borrar un registro borra sus archivos | hecho | `src/lib/respaldo.ts` (nombre con fecha); la foto de perfil va en la base y se borra con la cuenta |
| PLAN | Fase 0 (entrevistas, precio, pantallas de muestra) | decisión del usuario | — |
| PLAN | Probar la base en un teléfono | imposible sin teléfono o servidor externo | — |
| PLAN | Piloto y APK/release | decisión del usuario | — |
| PLAN-CRUCEPASS | Roles, 19 pantallas, barra inferior con botón central, reglas con pruebas, imágenes, verificación con capturas | hecho | `app/`, `BarraInferior.tsx`, `docs/IMAGENES-CODEX.md` |
| PROPUESTA §9 | Privacidad: datos mínimos, consentimiento y borrarlos | hecho ahora | «Borrar mi cuenta»; los datos no salen del teléfono |
| BRIEF (vuelta 3) | Tema oscuro Claro / Oscuro / Sistema guardado | hecho ahora | `src/ui/paletas.js`, `tailwind.config.js`, `src/preferencias.tsx`, `app/preferencias.tsx` · `tema.test.ts` |
| BRIEF (vuelta 3) | Tamaño de letra en toda la app | hecho | `src/components/Texto.tsx` (todas las pantallas usan este Text) |

## 3. Verificación de esta vuelta

- `npx tsc --noEmit`, `npx expo lint` y `npx jest` sin errores.
- Pruebas en el navegador (Expo web, 412×915 y 820×1180): todas las pantallas en tema oscuro; cambiar tema y letra no te saca de Preferencias; registro con todos los errores a la vez; borrar cuenta (contraseña equivocada no borra, la cuenta borrada ya no entra); respaldo descargado y restaurado eligiendo ese mismo archivo; PDF del comprobante impreso desde un marco con el comprobante (y renderizado a PDF con Chrome).
