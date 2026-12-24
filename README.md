<div align="center">

<img src="docs/assets/logo.svg" alt="PasanakuYa" width="96" height="96"/>

# PasanakuYa

**Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.**

<p>
<img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo" alt="Expo"/>
<img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react" alt="React_Native"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript"/>
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite" alt="SQLite"/>
<img src="https://img.shields.io/badge/Licencia-MIT-green?style=for-the-badge" alt="Licencia-MIT"/>
</p>

[Propuesta](#propuesta) · [Características](#características) · [Stack](#stack) · [Estructura](#estructura) · [Configuración](#configuración) · [Pruebas](#pruebas) · [Contribuir](#contribuir) · [Licencia](#licencia)

</div>

---

## Propuesta

Pasanaku con reglas aceptadas, historial de puntualidad y comprobante de cada aporte.

**Para:** Organizadores y grupos de comerciantes · **Estado:** 1.0 lista en el navegador y con pruebas; falta probar el APK en un teléfono y el piloto con clientes.

## Características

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

### Limitaciones conocidas
- Sin servidor: el enlace de consulta y el acceso de participante solo funcionan en el teléfono donde están los datos.
- En el navegador no se programan notificaciones locales (expo-notifications no lo permite); en el teléfono sí, a las 9:00.
- En el navegador, «Guardar o compartir PDF» abre la impresión del navegador con el comprobante (elige «Guardar como PDF»); en el teléfono se genera el archivo y se comparte.

## Stack

| Capa | Tecnología |
|---|---|
| App | React Native + Expo (TypeScript) |
| Navegación | Expo Router |
| Estilos | NativeWind (Tailwind CSS) con los tokens de la marca |
| Datos | SQLite local (expo-sqlite) |
| Pruebas | Jest (lógica y base SQLite real en memoria) |

## Roadmap

1. Completar la base (4 días)
2. Núcleo de la propuesta (8 días)
3. Diferenciador (7 días)
4. Piloto y lanzamiento (12 días)

[Auditoría y cumplimiento](docs/AUDITORIA.md) · [Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md)

## Estructura

```
PasanakuYa/
├── app/        # Pantallas y rutas
├── src/        # Base de datos, componentes y lógica
├── docs/       # Propuesta, planes y estado
└── .github/    # CI y plantillas
```

## Configuración

Requisitos: Node.js 20+ y Expo Go o un emulador.

```bash
git clone https://github.com/Luiss2080/PasanakuYa.git
cd PasanakuYa
npm install
npx expo start
```

## Pruebas

```bash
npm test
npx tsc --noEmit
npx expo lint
npx expo start --web   # vista previa en el navegador
```

Cuentas de prueba (solo en desarrollo): [docs/CREDENCIALES.md](docs/CREDENCIALES.md).

## Contribuir

Lee la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Seguridad: [SECURITY.md](SECURITY.md). Ayuda: [SUPPORT.md](SUPPORT.md).

## Licencia

Licencia MIT. Ver [LICENSE](LICENSE).

---

<div align="center">

Hecho por [Luiss2080](https://github.com/Luiss2080)

</div>
