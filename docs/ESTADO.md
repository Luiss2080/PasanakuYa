# Estado del código

## Ya funciona
- Listado y alta de grupo: `app/index.tsx`, `app/nuevo.tsx`.
- Detalle con participantes y "bolsa por ronda": `app/detalle/[id].tsx`.
- Validación de formularios con pruebas: `src/lib/modelo.ts`.
- Formularios y consultas de esta app: `src/config.ts`.

Falta probarlo en un teléfono o emulador. Todavía no se puede editar ni borrar.

## Siguiente (ver [PLAN.md](PLAN.md))
- [ ] Editar y borrar registros
- [ ] Reglas del grupo y aceptación
- [ ] Calendario de turnos
- [ ] Comprobante por aporte
- [ ] Historial de puntualidad
- [ ] Vista para cada miembro

## Cómo empezar
```bash
npm install
npx expo start
```
