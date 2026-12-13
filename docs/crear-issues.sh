#!/usr/bin/env bash
# Crea los issues del plan de PasanakuYa. Ejecutar una sola vez dentro del repo.
set -e
gh issue create --title "[F1-T1] Probar la base en un teléfono" --body "Fase 1: Completar la base. Criterio: Creo y consulto registros en modo avión sin errores. Ver docs/PLANNING.md."
gh issue create --title "[F1-T2] Editar y borrar registros" --body "Fase 1: Completar la base. Criterio: Corrijo o elimino un registro, con confirmación antes de borrar. Ver docs/PLANNING.md."
gh issue create --title "[F2-T1] Reglas del grupo y aceptación" --body "Fase 2: Núcleo de la propuesta. Criterio: Cada participante figura con la fecha en que aceptó las reglas. Ver docs/PLANNING.md."
gh issue create --title "[F2-T2] Calendario de turnos" --body "Fase 2: Núcleo de la propuesta. Criterio: Cada ronda tiene fecha y un solo beneficiario. Ver docs/PLANNING.md."
gh issue create --title "[F2-T3] Comprobante por aporte" --body "Fase 2: Núcleo de la propuesta. Criterio: Cada aporte genera un comprobante que se puede compartir. Ver docs/PLANNING.md."
gh issue create --title "[F3-T1] Historial de puntualidad" --body "Fase 3: Diferenciador. Criterio: Veo aportes a tiempo y atrasados por persona. Ver docs/PLANNING.md."
gh issue create --title "[F3-T2] Vista para cada miembro" --body "Fase 3: Diferenciador. Criterio: Un miembro consulta su estado sin editar nada. Ver docs/PLANNING.md."
gh issue create --title "[F4-T1] Piloto con 1 a 3 clientes" --body "Fase 4: Piloto y lanzamiento. Criterio: Usan la app dos semanas y anoto qué falta. Ver docs/PLANNING.md."
gh issue create --title "[F4-T2] APK y release v1.0.0" --body "Fase 4: Piloto y lanzamiento. Criterio: El APK instala y funciona en un teléfono limpio. Ver docs/PLANNING.md."
