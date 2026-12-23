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
- **Avisos y recordatorios**: campana con contador en el inicio; avisos de atrasos, aporte por vencer, turno de cobrar, pozo listo, reglas nuevas y reclamos (leídos, archivar con «Deshacer»). Notificaciones locales del teléfono a las 9:00 (en el navegador no se programan).
- **Estadísticas, historial y favoritos**: gráficos con SVG que crecen al aparecer; historial con filtros y agrupado por fecha; pasanakus favoritos con estrella.
- **Ayuda y reclamos**: preguntas frecuentes en acordeón; el participante reclama y el organizador responde, con seguimiento del estado.
- **Cuenta**: avatar con ícono y color, preferencias (recordatorios, tamaño de letra, reducir animaciones), términos y privacidad, bienvenida guiada la primera vez.
- **Enlace de consulta con vencimiento**: dura 90 días; vencido ya no muestra datos.
- **Responsive**: en tablet (≥ 768 px) el contenido se centra con ancho máximo y las listas pasan a 2 columnas.
- **Animaciones**: entradas escalonadas, botones que se achican al tocar, contadores, esqueletos con brillo, hojas con resorte, toast, fundido entre pestañas; todo respeta «reducir movimiento».

## Pendiente
- El enlace de consulta abre la app en el mismo teléfono (`pasanakuya://consulta/<código>`); falta un servidor para abrirlo desde otro teléfono.
- Probar las notificaciones locales en un teléfono (en web no se programan).
- Tema oscuro: no está implementado.
- Formularios en dos columnas en tablet: hoy se centran con ancho máximo en una sola columna.
- Probar en un teléfono Android/iOS real; hasta ahora se revisó en el navegador con react-native-web.

## Cómo empezar
```bash
npm install
npx expo start          # teléfono con Expo Go o emulador
npx expo start --web    # vista previa en el navegador
```
Cuentas de prueba: [CREDENCIALES.md](CREDENCIALES.md).
