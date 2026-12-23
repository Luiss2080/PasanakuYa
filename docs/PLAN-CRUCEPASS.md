# Plan «calidad CrucePass» — PasanakuYa

> Objetivo: pasar de la plantilla base (lista, alta y detalle genéricos) a una app completa de
> administración de pasanakus, offline con SQLite, con el acabado visual de CrucePass: cabecera con
> imagen y degradado, hoja blanca montada encima, radios 24/18/999, sombras suaves, títulos con barra
> de color, campos en píldora con ícono, botones con degradado, diálogos propios y estados vacíos
> ilustrados.

## 1. Roles y cuentas

| Rol | Qué hace |
|---|---|
| **Organizador** | Crea pasanakus, carga participantes, genera el calendario (orden de la lista o sorteo), intercambia turnos, registra aportes, entrega el pozo, define reglas y pide aceptación, comparte comprobantes, resúmenes y recordatorios por WhatsApp, hace respaldo. |
| **Participante** | Ve en solo lectura los pasanakus en los que está: su turno, el calendario (sin teléfonos ajenos), lo que pagó y lo que debe; acepta las reglas vigentes y descarga sus comprobantes. |

Cuentas locales en SQLite (contraseña con sal + SHA-256 iterado), «Recordarme», cambio de contraseña,
cierre de sesión y registro de organizadores nuevos. El organizador crea el acceso de cada participante
desde su ficha. Fila «Acceso rápido de prueba» en el login (solo `__DEV__`).

## 2. Pantallas

| # | Ruta | Pantalla | Rol | Historia |
|---|---|---|---|---|
| 1 | `app/login.tsx` | Inicio de sesión con cabecera ilustrada, acceso rápido de prueba y pie | — | — |
| 2 | `app/registro.tsx` | Crear cuenta de organizador | — | — |
| 3 | `app/index.tsx` | Inicio del organizador: resumen (por cobrar, atrasado, próximo pozo), accesos rápidos, próximas entregas y pasanakus en curso. Inicio del participante: sus pasanakus, su turno y su deuda | ambos | — |
| 4 | `app/pasanakus.tsx` | Lista de pasanakus con buscador y filtros (en curso, por iniciar, terminados) | Org. | — |
| 5 | `app/pasanaku-form.tsx` | Alta y edición: nombre, aporte, frecuencia, fecha de inicio, descripción y reglas iniciales | Org. | F1-T4 |
| 6 | `app/pasanaku/[id].tsx` | Detalle: pozo, progreso, ronda actual, accesos, próximas rondas, deudores, compartir resumen, editar y borrar | Org. | F1-T5 |
| 7 | `app/participantes/[grupoId].tsx` | Participantes del grupo: alta, edición (nombre, teléfono, cupos) y baja | Org. | — |
| 8 | `app/participante/[id].tsx` | Ficha del participante: puntualidad, historial a tiempo/atrasado, deuda, turno, acceso y enlace de consulta | Org. | HU-04 |
| 9 | `app/calendario/[grupoId].tsx` | Calendario de turnos: generar por orden o por sorteo, intercambiar turnos | Org. | HU-02 |
| 10 | `app/ronda/[id].tsx` | Aportes de la ronda: quién pagó y quién debe, registrar aporte, entregar el pozo | Org. | HU-03 |
| 11 | `app/comprobante/[id].tsx` | Comprobante del aporte: compartir por WhatsApp o PDF, anular | ambos | HU-03 |
| 12 | `app/reglas/[grupoId].tsx` | Reglas del grupo con versión y estado de aceptación de cada participante | ambos | HU-01 |
| 13 | `app/cobros.tsx` | Cobrar: pendientes de las rondas en curso y atrasados de todos los grupos, con recordatorio por WhatsApp | Org. | — |
| 14 | `app/personas.tsx` | Personas: todos los participantes con su puntualidad, para decidir a quién aceptar | Org. | HU-04 |
| 15 | `app/mi/[id].tsx` | Vista del participante dentro de un pasanaku (solo lectura) | Part. | HU-05 |
| 16 | `app/mis-pagos.tsx` | Mis pagos y comprobantes | Part. | HU-03 |
| 17 | `app/consulta/[token].tsx` | Página de consulta por enlace (sin sesión, solo lectura, sin teléfonos ajenos) | — | HU-05 |
| 18 | `app/ajustes.tsx` | Perfil, cambio de contraseña, respaldo, acerca de, cerrar sesión | ambos | — |
| 19 | `app/respaldo.tsx` | Respaldo y restauración en archivo JSON | Org. | F4-T2 |

Barra inferior oscura con botón central elevado (como «Pagar» en CrucePass):
- Organizador: Inicio · Pasanakus · **Cobrar** · Personas · Ajustes.
- Participante: Inicio · **Mis pagos** · Ajustes.

## 3. Reglas de negocio (con pruebas en `src/lib/__tests__`)

- **RP-01** Si cambian las reglas sube la versión y se vuelve a pedir aceptación.
- **RP-02** Nadie recibe dos veces con un solo cupo (calendario, intercambio y entrega del pozo).
- **RP-03** No se registra dos veces el mismo aporte (validación + índice único `ronda_id, participante_id`).
- **RP-04** Un aporte del día límite cuenta a tiempo.
- **RP-05** El enlace y la vista del participante no muestran teléfonos ajenos.
- Cálculos: fechas de rondas (semanal, quincenal, mensual), pozo por ronda, ronda actual, recaudado,
  por cobrar, deuda vencida por participante, puntualidad y calificación, número de comprobante.

## 4. Datos

Se reutilizan las tablas de la plantilla (`grupos`, `participantes`, `rondas`, `aportes`) y se agregan
con una migración nueva: `usuarios`, `sesion`, `reglas`, `aceptaciones` y columnas para organizador,
estado, cupos, enlace (token), entrega del pozo, método y número de comprobante. `turnos` de DATOS.md es
`rondas` (ya existe) y `miembros(token)` es la columna `participantes.token`.

## 5. Imágenes (Codex)

Ver [IMAGENES-CODEX.md](IMAGENES-CODEX.md): ícono, adaptive, splash, favicon, cabecera del login, pie del
login, cabecera de inicio, curva de tarjetas, ilustraciones (pozo, sorteo, calendario, comprobante,
reglas, respaldo) y estados vacíos.

## 6. Verificación

`npx tsc --noEmit`, `npm test`, `npx expo lint` y recorrido con capturas 412×915 en Expo web
(puerto 8088) de todas las pantallas de cada rol, con errores de validación y flujos de punta a punta.
