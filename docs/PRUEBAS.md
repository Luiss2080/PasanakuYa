# Plan de pruebas — PasanakuYa

## Estrategia
| Nivel | Qué cubre | Cómo |
|---|---|---|
| Unitarias | Reglas y cálculos de `src/lib/` | `npm test` |
| Tipos | Todo el proyecto | `npx tsc --noEmit` |
| Datos | Migraciones y consultas | Instalación limpia y actualización sobre datos existentes |
| Manuales | Flujos en teléfono | Casos de abajo |
| Piloto | Uso real | Dos semanas con clientes |

Las pruebas unitarias actuales cubren la validación de formularios. Cada regla nueva suma la suya.

## Casos de la base
| ID | Pasos | Resultado esperado |
|---|---|---|
| CB-01 | Instalar y abrir por primera vez | Se crea la base y se ve la lista vacía |
| CB-02 | Guardar con un campo obligatorio vacío | Avisa qué falta y no guarda |
| CB-03 | Crear un registro y reiniciar la app | El registro sigue |
| CB-04 | Repetir CB-03 en modo avión | Funciona igual |
| CB-05 | Abrir el detalle y agregar un movimiento | El total se actualiza |

## Casos de la propuesta

### HU-01 Reglas del grupo y aceptación

**Pruebas unitarias sugeridas**
- Caso correcto: queda la fecha de aceptación.
- Caso borde: Si cambian las reglas se vuelve a pedir aceptación.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-01a | Con datos cargados, cada participante acepta las reglas | Queda la fecha de aceptación |
| CP-01b | Forzar el caso borde | Si cambian las reglas se vuelve a pedir aceptación |
| CP-01c | Cerrar y abrir la app después de CP-01a | El resultado se conserva |
| CP-01d | Repetir en modo avión | Funciona igual |

### HU-02 Calendario de turnos

**Pruebas unitarias sugeridas**
- Caso correcto: cada ronda tiene fecha y un beneficiario.
- Caso borde: Nadie recibe dos veces con un solo cupo.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-02a | Con datos cargados, genero el calendario | Cada ronda tiene fecha y un beneficiario |
| CP-02b | Forzar el caso borde | Nadie recibe dos veces con un solo cupo |
| CP-02c | Cerrar y abrir la app después de CP-02a | El resultado se conserva |
| CP-02d | Repetir en modo avión | Funciona igual |

### HU-03 Comprobante por aporte

**Pruebas unitarias sugeridas**
- Caso correcto: se genera un comprobante para compartir.
- Caso borde: No se registra dos veces el mismo aporte.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-03a | Con datos cargados, registro un aporte | Se genera un comprobante para compartir |
| CP-03b | Forzar el caso borde | No se registra dos veces el mismo aporte |
| CP-03c | Cerrar y abrir la app después de CP-03a | El resultado se conserva |
| CP-03d | Repetir en modo avión | Funciona igual |

### HU-04 Historial de puntualidad

**Pruebas unitarias sugeridas**
- Caso correcto: veo aportes a tiempo y atrasados.
- Caso borde: Un aporte del día límite cuenta a tiempo.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-04a | Con datos cargados, abro a un participante | Veo aportes a tiempo y atrasados |
| CP-04b | Forzar el caso borde | Un aporte del día límite cuenta a tiempo |
| CP-04c | Cerrar y abrir la app después de CP-04a | El resultado se conserva |
| CP-04d | Repetir en modo avión | Funciona igual |

### HU-05 Vista para cada miembro

**Pruebas unitarias sugeridas**
- Caso correcto: ve su estado y el calendario en solo lectura.
- Caso borde: El enlace no muestra teléfonos ajenos.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-05a | Con datos cargados, un miembro abre su enlace | Ve su estado y el calendario en solo lectura |
| CP-05b | Forzar el caso borde | El enlace no muestra teléfonos ajenos |
| CP-05c | Cerrar y abrir la app después de CP-05a | El resultado se conserva |
| CP-05d | Repetir sin conexión y reconectar | No se pierde ni se duplica nada |

## Permisos y errores
- [x] Denegar cada permiso y comprobar que hay alternativa o explicación.
- [x] Llenar 1.000 registros y revisar que las listas sigan fluidas.
- [x] Actualizar desde la versión anterior sin perder datos.

## Lista antes de publicar
- [ ] Todos los casos en verde en un teléfono Android real. — *pendiente: necesita un teléfono (en el navegador ya funciona)*
- [x] Respaldo y restauración probados.
- [x] Textos revisados.

## Registro de ejecución
| Fecha | Versión | Teléfono | Casos fallidos | Notas |
|---|---|---|---|---|
| | | | | |
