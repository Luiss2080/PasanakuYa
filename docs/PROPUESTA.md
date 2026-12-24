# Especificación de la propuesta — PasanakuYa

> Documento vivo. [SPEC.md](SPEC.md) conserva las reglas de la versión base; si algo se contradice, vale lo que dice aquí.

## 1. Resumen
**Propuesta de valor:** Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.

**Cliente objetivo:** Organizadores y grupos de comerciantes. **Usuario principal:** organizador.

**Problema (por validar):** hoy no pueden que nadie diga que no sabía; ni saber a quién le toca y cuándo; ni dejar respaldo de cada pago, o lo hacen a mano.

## 2. Alcance
### Incluido
- Reglas del grupo y aceptación
- Calendario de turnos
- Comprobante por aporte
- Historial de puntualidad
- Vista para cada miembro (requiere servidor)

### Fuera de la 1.0
- Facturación fiscal.
- Cobros dentro de la app.
- Publicación en App Store.

## 3. Reglas de negocio
- **RP-01** Si cambian las reglas se vuelve a pedir aceptación.
- **RP-02** Nadie recibe dos veces con un solo cupo.
- **RP-03** No se registra dos veces el mismo aporte.
- **RP-04** Un aporte del día límite cuenta a tiempo.
- **RP-05** El enlace no muestra teléfonos ajenos.

## 4. Historias de usuario y criterios de aceptación

### HU-01 — Reglas del grupo y aceptación
**Como** organizador **quiero** reglas del grupo y aceptación **para** que nadie diga que no sabía.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 2 días.

- [x] Dado que uso la app, cuando cada participante acepta las reglas, entonces queda la fecha de aceptación.
- [x] Caso borde: Si cambian las reglas se vuelve a pedir aceptación.

### HU-02 — Calendario de turnos
**Como** organizador **quiero** calendario de turnos **para** saber a quién le toca y cuándo.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 3 días.

- [x] Dado que uso la app, cuando genero el calendario, entonces cada ronda tiene fecha y un beneficiario.
- [x] Caso borde: Nadie recibe dos veces con un solo cupo.

### HU-03 — Comprobante por aporte
**Como** organizador **quiero** comprobante por aporte **para** dejar respaldo de cada pago.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 3 días.

- [x] Dado que uso la app, cuando registro un aporte, entonces se genera un comprobante para compartir.
- [x] Caso borde: No se registra dos veces el mismo aporte.

### HU-04 — Historial de puntualidad
**Como** organizador **quiero** historial de puntualidad **para** decidir a quién aceptar en otra ronda.

**Fase:** 3 — Diferenciador. **Estimación:** 2 días.

- [x] Dado que uso la app, cuando abro a un participante, entonces veo aportes a tiempo y atrasados.
- [x] Caso borde: Un aporte del día límite cuenta a tiempo.

### HU-05 — Vista para cada miembro
**Como** organizador **quiero** vista para cada miembro **para** dar transparencia sin dejar editar.

**Fase:** 3 — Diferenciador. **Estimación:** 5 días.

- [x] Dado que uso la app, cuando un miembro abre su enlace, entonces ve su estado y el calendario en solo lectura.
- [x] Caso borde: El enlace no muestra teléfonos ajenos.

## 5. Pantallas
| Historia | Pantalla |
|---|---|
| HU-01 | Reglas del grupo y estado de aceptación |
| HU-02 | Calendario con intercambio de turnos |
| HU-03 | Aportes de la ronda y compartir comprobante |
| HU-04 | Ficha del participante |
| HU-05 | Página de consulta del miembro |

## 6. Datos sugeridos
Se agregan como migraciones nuevas sobre `src/db/schema.ts`; revisa las tablas existentes antes de crear otra con el mismo nombre.

| Historia | Tablas y campos |
|---|---|
| HU-01 | `reglas(grupo_id, texto, version), aceptaciones(miembro_id, fecha)` |
| HU-02 | `turnos(grupo_id, ronda, miembro_id, fecha)` |
| HU-03 | `aportes(turno_id, miembro_id, monto, fecha)` |
| HU-04 | `consulta sobre aportes y turnos` |
| HU-05 | `miembros(token)` |

## 7. Requisitos no funcionales
- Uso sin conexión en todo lo que no dependa de un servidor.
- Textos en español y montos en bolivianos.
- Acciones destructivas con confirmación.
- Listas fluidas con al menos 1.000 registros.

## 8. Servidor
- Vista para cada miembro: ve su estado y el calendario en solo lectura.

Todavía no está elegido; anota aquí la decisión antes de la fase que lo use.

## 9. Privacidad
Guardar solo los datos necesarios, pedir consentimiento antes de usar datos de terceros y permitir borrarlos.

## 10. Riesgos
| Riesgo | Mitigación |
|---|---|
| La función no resuelve un problema real | Entrevistar a 5 clientes antes de la fase 2 |
| El cliente no quiere cargar datos a mano | Medir el tiempo de carga en el piloto y simplificar formularios |
| Se pierden los datos si se daña el teléfono | Respaldo y restauración antes del piloto |
| El servidor agrega costo y mantenimiento | Validar la app sin conexión primero y elegir un plan gratuito para el piloto |
| Un enlace compartido expone datos | Tokens largos, con vencimiento y sin datos de terceros |

## 11. Criterios para lanzar
- [x] Todas las historias aceptadas.
- [x] Respaldo y restauración probados.
- [ ] Piloto de dos semanas sin errores que impidan trabajar. — *pendiente: lo hace el usuario con clientes reales, el teléfono o GitHub (piloto, APK, precio o publicación)*
