# Estado del código

App Expo (React Native) sin conexión, con SQLite local. Interfaz con la fórmula CrucePass (cabecera con imagen y degradado, hoja blanca montada, diálogos propios, estados vacíos ilustrados). Ver [PLAN-CRUCEPASS.md](PLAN-CRUCEPASS.md).

## Ya funciona
- **Cuentas y roles**: login con «Acceso rápido de prueba» (solo en desarrollo), registro de organizador, cambio de contraseña, edición de perfil y cierre de sesión. Organizador y participante tienen menús y rutas distintas.
- **Pasanakus (HU-01)**: crear, editar y borrar; monto, frecuencia (semanal, quincenal, mensual), fecha de inicio y categoría. Reglas con versión: si cambian, hay que volver a aceptarlas (RP-01).
- **Participantes**: alta y edición con 1 a 3 cupos, baja con confirmación; acceso de participante y enlace de consulta.
- **Calendario (HU-02)**: por orden de la lista o por sorteo, con vista previa; intercambio de turnos pendientes. Nadie cobra dos veces con un solo cupo (RP-02).
- **Aportes (HU-03)**: registro por ronda con fecha, método y nota, un aporte por persona y ronda (RP-03); comprobante numerado que se comparte por WhatsApp o en PDF; anulación; entrega del pozo.
- **Puntualidad (HU-04)**: ficha con porcentaje, historial y desempeño en otros pasanakus; listado de personas; pagar el día límite cuenta como a tiempo (RP-04).
- **Vista del miembro (HU-05)**: el participante ve su deuda, turno, calendario y reglas en solo lectura, desde su cuenta o por enlace, sin teléfonos ajenos (RP-05).
- **Cobrar**: atrasados y pendientes de la ronda en curso, con recordatorio por WhatsApp.
- **Respaldo**: guardar y restaurar los pasanakus del organizador en un archivo JSON (probado en el navegador con un archivo real: se descarga y se vuelve a elegir con expo-document-picker).
- **Avisos y recordatorios**: campana con contador en el inicio; avisos de atrasos, aporte por vencer, turno de cobrar, pozo listo, reglas nuevas y reclamos (leídos, archivar con «Deshacer»). Notificaciones locales del teléfono a las 9:00 (en el navegador no se programan).
- **Estadísticas, historial y favoritos**: gráficos con SVG que crecen al aparecer; historial con filtros y agrupado por fecha; pasanakus favoritos con estrella.
- **Ayuda y reclamos**: preguntas frecuentes en acordeón; el participante reclama y el organizador responde, con seguimiento del estado.
- **Cuenta**: avatar con foto, ícono o color, preferencias (recordatorios, tema Claro / Oscuro / Sistema, tamaño de letra, reducir animaciones), términos y privacidad, bienvenida guiada la primera vez y **borrar mi cuenta** con sus datos.
- **Tema oscuro**: paleta `noche-*` en `tailwind.config.js` con variantes `dark:` en todas las pantallas; colores sueltos con `usePaleta()`.
- **Listas largas**: Pasanakus, Personas, Historial y Cobrar se pintan por tramos de 30 («Ver más» al llegar al final).
- **Enlace de consulta con vencimiento**: dura 90 días; vencido ya no muestra datos.
- **Responsive**: en tablet (≥ 768 px) el contenido se centra con ancho máximo, las listas pasan a 2 columnas y los formularios a dos columnas.
- **Animaciones**: entradas escalonadas, botones que se achican al tocar, contadores, esqueletos con brillo, hojas con resorte, toast, fundido entre pestañas; todo respeta «reducir movimiento».

## Pendiente (requiere teléfono, servidor o decisión del usuario)
- El enlace de consulta y el acceso de participante solo funcionan en el mismo teléfono (`pasanakuya://consulta/<código>`): abrirlo desde otro teléfono necesita un servidor (F3-T9), que no está elegido.
- Notificaciones locales: en el navegador no se programan (limitación de expo-notifications en web); falta verlas llegar en un teléfono.
- PDF del comprobante: en el navegador abre la impresión con el comprobante (probado); falta compartir el archivo PDF desde un teléfono.
- APK, prueba en un teléfono Android real en modo avión, piloto con clientes y release v1.0.0.

## Cómo empezar
```bash
npm install
npx expo start          # teléfono con Expo Go o emulador
npx expo start --web    # vista previa en el navegador
```
Cuentas de prueba: [CREDENCIALES.md](CREDENCIALES.md).
