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

**Para:** Organizadores y grupos de comerciantes · **Estado:** en desarrollo (base programada, sin probar en teléfono)

## Características

### Ya programado
- Lista y alta, pantalla de detalle y formularios: grupos con participantes y bolsa por ronda.
- Base de datos local SQLite y validaciones con pruebas.

### Planificado
- [ ] Reglas del grupo y aceptación
- [ ] Calendario de turnos
- [ ] Comprobante por aporte
- [ ] Historial de puntualidad
- [ ] Vista para cada miembro (requiere servidor)

## Stack

| Capa | Tecnología |
|---|---|
| App | React Native + Expo (TypeScript) |
| Navegación | Expo Router |
| Estilos | NativeWind (Tailwind CSS) con los tokens de la marca |
| Datos | SQLite local (expo-sqlite) |
| Pruebas | Jest |

## Roadmap

1. Completar la base (4 días)
2. Núcleo de la propuesta (8 días)
3. Diferenciador (7 días)
4. Piloto y lanzamiento (12 días)

[Propuesta](docs/PROPUESTA.md) · [Especificación base](docs/SPEC.md) · [Plan](docs/PLAN.md) · [Planning](docs/PLANNING.md) · [Roadmap](docs/ROADMAP.md) · [Backlog](docs/BACKLOG.md) · [Estado del código](docs/ESTADO.md)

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
```

## Contribuir

Leé la [guía de contribución](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md). Seguridad: [SECURITY.md](SECURITY.md). Ayuda: [SUPPORT.md](SUPPORT.md).

## Licencia

Licencia MIT. Ver [LICENSE](LICENSE).

---

<div align="center">

Hecho por [Luiss2080](https://github.com/Luiss2080)

</div>
