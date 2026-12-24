# Especificación — PasanakuYa

> Documento vivo. Si una decisión cambia, se actualiza acá primero y después en el código.

## 1. Resumen

**Propuesta de valor:** Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.

**Cliente objetivo:** Organizadores y grupos de comerciantes. **Usuario principal:** organizador.

**Problema (por validar con entrevistas):** hoy se resuelve con cuaderno, planillas o mensajes sueltos, y cuesta:
- Que nadie diga que no sabía.
- Saber a quién le toca y cuándo.
- Dejar respaldo de cada pago.
- Decidir a quién aceptar en otra ronda.
- Dar transparencia sin dejar editar.

**Métricas de éxito**
- Cargar un registro nuevo en menos de 1 minuto.
- Encontrar un registro existente en menos de 10 segundos.
- Al menos un cliente del piloto acepta pagar después de dos semanas de uso.

## 2. Alcance

### Ya programado
- Lista principal: ver registros y abrir uno.
- Alta: cargar un registro nuevo con validación.
- Detalle: ver el registro, sus movimientos y el total.

### Incluido en la 1.0
- Editar y borrar registros.
- Reglas del grupo y aceptación.
- Calendario de turnos.
- Comprobante por aporte.
- Historial de puntualidad.
- Vista para cada miembro (requiere servidor).
- Respaldo y restauración de la base.

### Fuera de la 1.0
- Facturación fiscal.
- Cobros o pagos en línea dentro de la app.
- Publicación en App Store.
- Varios negocios en una misma instalación.

## 3. Reglas de negocio

### Generales
- **RB-01** Ningún registro se guarda sin sus campos obligatorios.
- **RB-02** Los montos son números mayores o iguales a cero, en bolivianos.
- **RB-03** Las fechas se guardan en formato ISO y se muestran en formato local.
- **RB-04** Toda acción que borra o anula pide confirmación.
- **RB-05** Los totales y saldos se calculan desde los movimientos; no se escriben a mano.

### De la propuesta
- **RP-01** Si cambian las reglas se vuelve a pedir aceptación.
- **RP-02** Nadie recibe dos veces con un solo cupo.
- **RP-03** No se registra dos veces el mismo aporte.
- **RP-04** Un aporte del día límite cuenta a tiempo.
- **RP-05** El enlace no muestra teléfonos ajenos.

## 4. Historias de usuario y criterios de aceptación

Formato: **Dado** un contexto, **Cuando** el usuario hace algo, **Entonces** pasa algo verificable.

### HU-01 — Reglas del grupo y aceptación

**Como** organizador **quiero** reglas del grupo y aceptación **para** que nadie diga que no sabía.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando cada participante acepta las reglas, entonces queda la fecha de aceptación.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-01, entonces la app lo impide o lo avisa: «Si cambian las reglas se vuelve a pedir aceptación».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-02 — Calendario de turnos

**Como** organizador **quiero** calendario de turnos **para** saber a quién le toca y cuándo.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando genero el calendario, entonces cada ronda tiene fecha y un beneficiario.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-02, entonces la app lo impide o lo avisa: «Nadie recibe dos veces con un solo cupo».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-03 — Comprobante por aporte

**Como** organizador **quiero** comprobante por aporte **para** dejar respaldo de cada pago.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando registro un aporte, entonces se genera un comprobante para compartir.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-03, entonces la app lo impide o lo avisa: «No se registra dos veces el mismo aporte».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-04 — Historial de puntualidad

**Como** organizador **quiero** historial de puntualidad **para** decidir a quién aceptar en otra ronda.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando abro a un participante, entonces veo aportes a tiempo y atrasados.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-04, entonces la app lo impide o lo avisa: «Un aporte del día límite cuenta a tiempo».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-05 — Vista para cada miembro

**Como** organizador **quiero** vista para cada miembro **para** dar transparencia sin dejar editar.

**Fase:** ver [PLANNING.md](PLANNING.md). **Requiere servidor.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando un miembro abre su enlace, entonces ve su estado y el calendario en solo lectura.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-05, entonces la app lo impide o lo avisa: «El enlace no muestra teléfonos ajenos».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

## 5. Pantallas y navegación
- `app/index.tsx` — Lista principal.
- `app/nuevo.tsx` — Alta.
- `app/detalle/[id].tsx` — Detalle.
- HU-01: Reglas del grupo y estado de aceptación.
- HU-02: Calendario con intercambio de turnos.
- HU-03: Aportes de la ronda y compartir comprobante.
- HU-04: Ficha del participante.
- HU-05: Página de consulta del miembro.

Detalle en [PANTALLAS.md](PANTALLAS.md).

## 6. Modelo de datos
Tablas actuales: `grupos`, `participantes`, `rondas`, `aportes`. Cambios previstos y SQL en [DATOS.md](DATOS.md).

## 7. Casos borde a contemplar
- Base vacía en el primer uso.
- Nombres repetidos, textos muy largos y caracteres especiales.
- Permiso de cámara, ubicación o avisos denegado.
- La app se cierra en medio de un guardado.
- Cambio de fecha o zona horaria del teléfono.
- Si cambian las reglas se vuelve a pedir aceptación.
- Nadie recibe dos veces con un solo cupo.
- No se registra dos veces el mismo aporte.
- Un aporte del día límite cuenta a tiempo.
- El enlace no muestra teléfonos ajenos.

## 8. Requisitos no funcionales
- Uso sin conexión en todo lo que no dependa de un servidor.
- Textos en español.
- Listas fluidas con 1.000 registros.
- Botones táctiles de al menos 44 puntos y buen contraste.
- Datos personales mínimos y borrables.

### Capacidades que usa
| Módulo | Para qué |
|---|---|
| expo-sqlite | Datos locales |
| expo-sharing | Compartir archivos |

## 9. Riesgos y mitigaciones
| Riesgo | Mitigación |
|---|---|
| El problema no es lo bastante importante | Entrevistar antes de construir |
| Cargar datos a mano cansa | Medir el tiempo de carga en el piloto |
| Se pierde o daña el teléfono | Respaldo y restauración |
| Permiso denegado | Alternativa manual en cada función |
| Costo y caídas del servidor | La app sigue registrando sin conexión y reintenta |

## 10. Criterios para lanzar la 1.0.0
- [x] Todas las historias aceptadas (verificadas en el navegador; falta el teléfono).
- [x] `npx tsc --noEmit` y `npm test` sin errores.
- [ ] APK probado en un teléfono limpio y en modo avión. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
- [x] Respaldo y restauración probados (con pruebas automáticas).
- [ ] Piloto de dos semanas sin errores que impidan trabajar. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*

## 11. Glosario
- **grupos**: tabla con nombre, monto aporte, frecuencia, fecha inicio.
- **participantes**: tabla con grupo id, nombre, telefono, turno.
- **rondas**: tabla con grupo id, numero, beneficiario id, fecha.
- **aportes**: tabla con ronda id, participante id, monto, fecha, pagado.

## 12. Mensajes estándar
| Situación | Mensaje |
|---|---|
| Guardado | Guardado correctamente. |
| Error al guardar | No se pudo guardar. Intenta de nuevo. |
| Campo vacío | Completa este campo. |
| Lista vacía | Todavía no hay registros. |
| Confirmar borrado | ¿Seguro que quieres borrarlo? Esta acción no se puede deshacer. |
| RP-01 | Si cambian las reglas se vuelve a pedir aceptación. |
| RP-02 | Nadie recibe dos veces con un solo cupo. |
| RP-03 | No se registra dos veces el mismo aporte. |
| RP-04 | Un aporte del día límite cuenta a tiempo. |
| RP-05 | El enlace no muestra teléfonos ajenos. |

## 13. Trazabilidad
| Historia | Regla | Pantalla | Datos |
|---|---|---|---|
| HU-01 | RP-01 | Reglas del grupo y estado de aceptación | reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha) |
| HU-02 | RP-02 | Calendario con intercambio de turnos | turnos(grupo_id, ronda, miembro_id, fecha) |
| HU-03 | RP-03 | Aportes de la ronda y compartir comprobante | aportes(turno_id, miembro_id, monto, fecha) |
| HU-04 | RP-04 | Ficha del participante | consulta sobre aportes y turnos |
| HU-05 | RP-05 | Página de consulta del miembro | miembros(token) |

## 14. Documentos relacionados
[PROPUESTA.md](PROPUESTA.md) · [PLANNING.md](PLANNING.md) · [ROADMAP.md](ROADMAP.md) · [BACKLOG.md](BACKLOG.md) · [DATOS.md](DATOS.md) · [PANTALLAS.md](PANTALLAS.md) · [PRUEBAS.md](PRUEBAS.md) · [ARQUITECTURA.md](ARQUITECTURA.md)
