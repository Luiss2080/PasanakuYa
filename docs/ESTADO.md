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
- **Respaldo**: guardar y restaurar los pasanakus del organizador en un archivo JSON.

## Pendiente
- El enlace de consulta abre la app en el mismo teléfono (`pasanakuya://consulta/<código>`); falta un servidor para abrirlo desde otro teléfono.
- Recordatorios automáticos con notificaciones locales (hoy se mandan a mano por WhatsApp).
- Probar en un teléfono Android/iOS real; hasta ahora se revisó en el navegador con react-native-web.

## Cómo empezar
```bash
npm install
npx expo start          # teléfono con Expo Go o emulador
npx expo start --web    # vista previa en el navegador
```
Cuentas de prueba: [CREDENCIALES.md](CREDENCIALES.md).
