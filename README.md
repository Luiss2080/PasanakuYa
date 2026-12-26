<div align="center">
  <img src="docs/assets/logo.svg" width="96" alt="Logo de PasanakuYa" />
  <h1>PasanakuYa</h1>
  <p><b>Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.</b></p>
  <img src="https://img.shields.io/badge/estado-en%20desarrollo-orange?style=for-the-badge" alt="estado en desarrollo" />
  <img src="https://img.shields.io/badge/Expo-58-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/NativeWind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="NativeWind 4" />
  <img src="https://img.shields.io/badge/SQLite-local-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite local" />
  <img src="https://img.shields.io/github/actions/workflow/status/Luiss2080/PasanakuYa/ci.yml?branch=main&style=for-the-badge&label=CI" alt="Estado de CI" />
  <img src="https://img.shields.io/badge/licencia-MIT-green?style=for-the-badge" alt="licencia MIT" />
  <img src="https://img.shields.io/github/last-commit/Luiss2080/PasanakuYa?style=for-the-badge&color=0ea5e9" alt="Último commit" />
  <p>
    <a href="#-inicio-rápido">Inicio rápido</a> ·
    <a href="#-características">Características</a> ·
    <a href="#️-arquitectura">Arquitectura</a> ·
    <a href="#-pruebas">Pruebas</a> ·
    <a href="#-lo-que-todavía-no-existe">Limitaciones</a> ·
    <a href="#-contribuir">Contribuir</a>
  </p>
</div>

**PasanakuYa** es una app móvil para Android e iOS que funciona sin conexión: los datos quedan en el teléfono.

**Para:** organizadores y grupos de comerciantes · **Estado:** 1.0 lista en el navegador y con pruebas; falta probar el APK en un teléfono y el piloto con clientes.

## 🎬 Vista rápida

Capturas reales de la app en el navegador, a tamaño de celular, con datos de ejemplo ficticios.

<table>
 <tr>
  <td align="center" valign="top"><img src="docs/screenshots/app-bienvenida.png" width="240" alt="Bienvenida"><br><sub>Bienvenida</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/app-acceso.png" width="240" alt="Inicio de sesión"><br><sub>Inicio de sesión</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/app-inicio.png" width="240" alt="Inicio: por cobrar en la ronda"><br><sub>Inicio: por cobrar en la ronda</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/app-pasanakus.png" width="240" alt="Pasanakus"><br><sub>Pasanakus</sub></td>
 </tr>
 <tr>
  <td align="center" valign="top"><img src="docs/screenshots/app-pasanaku.png" width="240" alt="Ronda, aportes y entrega del pozo"><br><sub>Ronda, aportes y entrega del pozo</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/app-historial.png" width="240" alt="Historial de aportes"><br><sub>Historial de aportes</sub></td>
  <td align="center" valign="top"><img src="docs/screenshots/app-estadisticas.png" width="240" alt="Estadísticas y puntualidad"><br><sub>Estadísticas y puntualidad</sub></td>
 </tr>
</table>

```text
Crear el pasanaku → aceptar las reglas → turnos (orden o sorteo) → aportes con comprobante
   → entrega del pozo → puntualidad e historial
```

## ✨ Características

- **Cuentas y roles:** organizador (registro propio) y participante (el organizador le da acceso). Contraseñas con sal y hash, «Recordarme», cambio de contraseña y **borrar mi cuenta** con sus datos.
- **Reglas del grupo (HU-01):** versión y fecha de aceptación de cada participante; si cambian, se vuelve a pedir aceptación (RP-01).
- **Calendario de turnos (HU-02):** por orden o por sorteo con ruleta, intercambio de turnos; nadie cobra dos veces con un solo cupo (RP-02).
- **Aportes y comprobante (HU-03):** un aporte por persona y ronda (RP-03), comprobante numerado por WhatsApp o en PDF, anulación y entrega del pozo.
- **Puntualidad (HU-04):** ficha con aportes a tiempo y atrasados; pagar el día límite cuenta a tiempo (RP-04).
- **Vista del miembro (HU-05):** el participante ve su estado y el calendario en solo lectura, sin teléfonos ajenos (RP-05), desde su cuenta o por enlace con vencimiento.
- **Cobrar, personas, historial, estadísticas, avisos y reclamos** con seguimiento.
- **Respaldo y restauración** en un archivo JSON (probado de punta a punta con un archivo real).
- **Preferencias:** tema **Claro / Oscuro / Sistema**, tamaño de letra, reducir animaciones, recordatorios y agrupar historial.
- **Responsive** para celular y tablet, listas largas por tramos (pensadas para 1.000 registros) y accesibilidad (etiquetas, 44 px, escala de texto).

## 🏗️ Arquitectura

```mermaid
flowchart LR
    P["Pantallas<br/>app/ (Expo Router)"] --> C["Componentes y reglas<br/>src/components y src/lib"]
    C --> D["Consultas y migraciones<br/>src/db"]
    D --> S[("SQLite<br/>en el dispositivo")]
```

| Capa | Tecnología |
|---|---|
| App | React Native + Expo (TypeScript) |
| Navegación | Expo Router |
| Estilos | NativeWind (Tailwind CSS) con los tokens de la marca |
| Datos | SQLite local (expo-sqlite) |
| Pruebas | Jest (lógica y base SQLite real en memoria) |

<details>
<summary>Estructura de carpetas</summary>

```text
PasanakuYa/
├── app/        # Pantallas y rutas (Expo Router)
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes, capturas y estado
└── .github/    # CI y plantillas
```

</details>

## 🚀 Inicio rápido

| Requisito | Versión |
|---|---|
| Node.js | 20 o superior |
| Teléfono o emulador | Expo Go, o un emulador de Android o iOS |

1. Clona el repositorio e instala las dependencias.
   ```bash
   git clone https://github.com/Luiss2080/PasanakuYa.git
   cd PasanakuYa
   npm install
   ```
2. Levanta la app y escanea el código QR con Expo Go. La base local se crea sola en el primer arranque.
   ```bash
   npx expo start
   ```
3. O mírala en el navegador.
   ```bash
   npx expo start --web
   ```

Cuentas de prueba (solo en desarrollo): [docs/CREDENCIALES.md](docs/CREDENCIALES.md).

## 🧪 Pruebas

```bash
npm test
npx tsc --noEmit
npm run lint
```

Las pruebas cubren la lógica y las consultas sobre una base SQLite real en memoria.

## 🔒 Seguridad

- Los datos se guardan solo en el dispositivo (SQLite): no hay servidor ni cuentas en la nube.
- Las contraseñas locales se guardan con sal y hash. Protegen la entrada a la app, pero no reemplazan el bloqueo del teléfono.
- El respaldo se hace a mano: si se pierde el teléfono sin haber guardado uno, se pierden los datos.
- Los problemas de seguridad se informan según la [política de seguridad](SECURITY.md).

## 🚧 Lo que todavía no existe

- Sin servidor: el enlace de consulta y el acceso de participante solo funcionan en el teléfono donde están los datos.
- En el navegador no se programan notificaciones locales (expo-notifications no lo permite); en el teléfono sí, a las 9:00.
- En el navegador, «Guardar o compartir PDF» abre la impresión del navegador con el comprobante (elige «Guardar como PDF»); en el teléfono se genera el archivo y se comparte.
- Prueba del APK en un teléfono real y piloto con clientes.

📋 [Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md) · [Auditoría](docs/AUDITORIA.md)

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Lee la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md) antes de abrir un pull request. Para errores o ideas abre un [issue](../../issues/new); los problemas de seguridad se informan según la [política de seguridad](SECURITY.md). Ayuda en [SUPPORT.md](SUPPORT.md) y cambios en el [CHANGELOG](CHANGELOG.md).

## 📄 Licencia

Distribuido bajo la licencia **MIT**. Ver [LICENSE](LICENSE).

<div align="center">
  <sub>Hecho por Luiss2080 · PasanakuYa</sub>
</div>
