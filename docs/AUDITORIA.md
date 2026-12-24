# Auditoría de PasanakuYa (tercera vuelta)

Revisión hecha leyendo el código de `app/` y `src/`, los documentos de `docs/` y comparando con las capturas de CrucePass (`C:\laragon\www\CrucePass\docs\capturas\app\`). La app no tiene servidor: todo vive en SQLite en el teléfono, así que no aplica la revisión de rutas, CORS ni límites de intentos en un servidor.

## 1. Hallazgos

| # | Área | Hallazgo | Gravedad | Arreglo |
|---|---|---|---|---|
| 1 | Apariencia | No hay tema oscuro: `darkMode: 'class'` está en `tailwind.config.js` pero no hay paleta oscura, variantes `dark:` ni opción en Preferencias. | Alta | Paleta oscura en `tailwind.config.js` (`src/ui/paletas.js`), variantes `dark:` en todas las pantallas, colores sueltos con `usePaleta()` y opción Claro / Oscuro / Sistema guardada en la cuenta. |
| 2 | Validaciones | El registro muestra un solo error por vez: corriges uno, tocas «Crear cuenta» y aparece el siguiente. | Alta | `validarRegistro()` en `src/lib/roles.ts` devuelve todos los errores a la vez y cada uno se ve junto a su campo. |
| 3 | Privacidad (SPEC §8, PROPUESTA §9) | «Datos personales mínimos y borrables»: no hay forma de borrar la cuenta ni sus datos. | Alta | «Borrar mi cuenta» en Ajustes con contraseña y confirmación: el organizador borra sus pasanakus y los accesos que creó; el participante borra su acceso y sus reclamos. |
| 4 | Rendimiento (SPEC §8, PRUEBAS) | «Listas fluidas con 1.000 registros»: Pasanakus, Personas, Historial y Cobrar pintan todas las filas de una vez. | Media | Las listas largas se pintan por tramos (`useTramos`, 30 filas y «Ver más» al llegar al final) con prueba de la lógica. |
| 5 | Consistencia | Archivos de más de 300 líneas: `src/db/consultas.ts` (595), `app/index.tsx` (563), `src/lib/pasanaku.ts` (433), `app/reclamos.tsx` (419). | Media | Se parten por tema sin cambiar las importaciones (los archivos originales reexportan). |
| 6 | Configuración | `app.json` tiene `userInterfaceStyle: "light"`: en el teléfono la opción «Sistema» nunca vería el modo oscuro. | Media | `userInterfaceStyle: "automatic"`. |
| 7 | Notificaciones | No hay `setNotificationHandler`: con la app abierta, el teléfono no muestra el recordatorio. | Baja | Se configura al cargar el servicio de recordatorios (solo en el teléfono). |
| 8 | Notificaciones | En el navegador no se programan notificaciones locales (expo-notifications no lo permite en web). | Baja | Limitación documentada en Preferencias, README y ESTADO; en el teléfono sí se programan. |
| 9 | Enlace de consulta (HU-05) | Sin servidor, el enlace `pasanakuya://consulta/<código>` solo abre la app en el mismo teléfono donde están los datos. | Media | Limitación documentada en la ficha del participante, README y ESTADO; el servidor queda fuera (decisión del usuario, F3-T9). |
| 10 | Respaldo | El respaldo no se había probado de punta a punta con un archivo real. | Media | Probado en el navegador: se descarga el JSON y se restaura eligiendo ese archivo con expo-document-picker. |
| 11 | Comprobante | El PDF del comprobante no se había probado. | Media | Probado en el navegador (abre la impresión del navegador con el HTML del comprobante); en el teléfono genera el PDF y lo comparte. |
| 12 | Docs | ESTADO.md da como pendiente «formularios en dos columnas en tablet» (ya hecho con `FilaCampos`); PLANNING, PROPUESTA y PRUEBAS tienen todo sin marcar. | Baja | Docs al día y cada ítem marcado en su documento. |
| 13 | Accesibilidad | Botones táctiles con `accessibilityRole` y etiqueta; `Pulsa` y los campos cumplen 44 px. El texto escala con «Tamaño de letra» en toda la app porque todos los textos usan `src/components/Texto.tsx`. | — | Sin cambios; se revisó el contraste del tema oscuro (texto `#E2E8F0` sobre `#1A1530`). |
| 14 | SQLiteProvider | `onInit={prepararBase}` es una función de módulo y `databaseName` una constante: estables entre renders. | — | Verificado en el navegador cambiando tema y letra: la pantalla no vuelve al Inicio. |
| 15 | Pruebas | Sin prueba: validación del registro, borrado de cuenta, tramos de listas, preferencia de tema. | Media | Pruebas nuevas en `src/lib/__tests__/`. |
| 16 | Comparación con CrucePass | CrucePass tiene preferencia de tema en «Mi cuenta → Preferencias»; PasanakuYa tenía el resto (cabecera con imagen, hoja montada, barra con botón central, diálogos propios, toast, estados vacíos ilustrados, redes con íconos reales). | Alta (cubierto por el 1) | Tema oscuro. |

Resumen: 16 hallazgos (4 altos contando el de CrucePass, 7 medios, 3 bajos y 2 sin problema).

## 2. Cumplimiento de documentos

Se completa al terminar los arreglos (ver abajo).
