# Changelog

Todos los cambios notables de este proyecto se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado sigue [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Agregado
- Sorteo de turnos con ruleta animada que se detiene en quien cobra primero (sin giro si se pide reducir movimiento).
- Foto de perfil desde la galería, guardada solo en el teléfono.
- Formularios en dos columnas en tablet (crear cuenta, nuevo pasanaku, participantes, mis datos, contraseña y acceso).
- El respaldo (versión 2) también lleva reclamos, favoritos y avisos; los respaldos de la versión 1 se siguen leyendo.
- Segunda vuelta estilo CrucePass: avisos con notificaciones locales, estadísticas con gráficos, historial con filtros, favoritos, centro de ayuda, reclamos con seguimiento, preferencias, avatar, términos y bienvenida guiada de 3 pasos.
- Animaciones: contadores, esqueletos con brillo, hoja inferior con resorte, toast con «Deshacer», acordeón, filas deslizables y fundido entre pestañas.
- Diseño responsive para tablet; enlace de consulta que vence a los 90 días; migraciones a prueba de corrida doble.

### Cambiado
- Estilos con NativeWind (Tailwind): pantallas y componentes usan className con los tokens de la marca; style queda para imágenes, valores animados, medidas calculadas y componentes de terceros.
- Textos en tú (sin voseo) y sin emojis en textos y mensajes.
- Interfaz completa con la fórmula CrucePass: 19 pantallas, imágenes generadas con Codex, ícono y splash propios.
- Cuentas de organizador y participante con contraseña cifrada, acceso rápido de prueba y fila «Síguenos en redes» en el login.
- Reglas con versión y aceptación, calendario por lista o sorteo, intercambio de turnos, aportes con comprobante (WhatsApp y PDF), entrega del pozo y cobros.
- Puntualidad de cada persona, vista de solo lectura del participante y enlace de consulta.
- Respaldo y restauración en archivo; datos de ejemplo realistas y una cuenta vacía.
- Estructura inicial del repositorio: licencia MIT, guía de contribución, código de conducta, política de seguridad, soporte, plantillas de issues y pull requests, CI y Dependabot.
- Proyecto Expo (TypeScript) con Expo Router, SQLite local con migraciones, tema, utilidades de formato y CSV, y pruebas.
- Documentación: README, arquitectura y modelo de datos.
