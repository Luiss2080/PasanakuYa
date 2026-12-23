import type { SQLiteDatabase } from 'expo-sqlite';

import { sumarDias, sumarMeses } from '../lib/fechas';
import { hoyISO } from '../lib/format';
import { CUENTAS_DEMO, GRUPOS_DEMO, aleatorio } from '../lib/demo';
import { cuotaDe, fechasRondas, generarToken, METODOS, numeroComprobante, ordenCupos, sortearCupos } from '../lib/pasanaku';
import { buscarUsuario, crearUsuario } from './cuentas';

const MARCA = 'demo_sembrado';

/**
 * Crea las cuentas de demostración y, una sola vez, los pasanakus de Carmen con fechas relativas a hoy:
 * dos en curso con atrasos, uno por iniciar (sin calendario) y uno terminado. Elena queda sin datos.
 */
export async function sembrarDemo(db: SQLiteDatabase, hoy = hoyISO()): Promise<void> {
  const ids: Record<string, number> = {};
  for (const c of CUENTAS_DEMO) {
    const existente = await buscarUsuario(db, c.usuario);
    ids[c.usuario] = existente ? existente.id : await crearUsuario(db, c);
  }
  if (await db.getFirstAsync('SELECT valor FROM sesion WHERE clave = ?', MARCA)) return;

  const azar = aleatorio(2026);
  await db.withTransactionAsync(async () => {
    for (const [gi, g] of GRUPOS_DEMO.entries()) {
      const inicio = g.frecuencia === 'mensual' ? sumarMeses(hoy, g.desfase) : sumarDias(hoy, g.desfase);
      const creado = sumarDias(inicio, -14);
      const r = await db.runAsync(
        'INSERT INTO grupos (nombre, monto_aporte, frecuencia, fecha_inicio, descripcion, categoria, organizador_id, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        g.nombre,
        g.monto,
        g.frecuencia,
        inicio,
        g.descripcion,
        g.categoria,
        ids.carmen,
        `${creado}T10:00:00.000Z`,
      );
      const grupoId = r.lastInsertRowId;

      const reglaIds: number[] = [];
      for (const [vi, texto] of g.reglas.entries()) {
        const rr = await db.runAsync('INSERT INTO reglas (grupo_id, texto, version, creado_en) VALUES (?, ?, ?, ?)', grupoId, texto, vi + 1, `${sumarDias(creado, vi * 20)}T12:00:00.000Z`);
        reglaIds.push(rr.lastInsertRowId);
      }

      const pids: number[] = [];
      for (const [pi, p] of g.participantes.entries()) {
        const rp = await db.runAsync(
          'INSERT INTO participantes (grupo_id, nombre, telefono, turno, cupos, usuario_id, token, token_creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          grupoId,
          p.nombre,
          p.telefono,
          pi + 1,
          p.cupos ?? 1,
          p.cuenta ? ids[p.cuenta] : null,
          generarToken(azar),
          hoy,
        );
        pids.push(rp.lastInsertRowId);
      }

      for (const [pi, version] of g.aceptaron) {
        for (let v = 1; v <= version; v++) {
          await db.runAsync('INSERT INTO aceptaciones (participante_id, regla_id, fecha) VALUES (?, ?, ?)', pids[pi], reglaIds[v - 1], `${sumarDias(creado, (v - 1) * 20 + 1 + pi)}T15:00:00.000Z`);
        }
      }

      if (!g.conCalendario) continue;
      const cupos = g.participantes.map((p, i) => ({ id: pids[i], cupos: p.cupos ?? 1, turno: i + 1 }));
      const orden = gi === 0 ? sortearCupos(ordenCupos(cupos), aleatorio(7)) : ordenCupos(cupos);
      const fechas = fechasRondas(inicio, g.frecuencia, orden.length);
      for (const p of cupos) await db.runAsync('UPDATE participantes SET turno = ? WHERE id = ?', orden.indexOf(p.id) + 1, p.id);

      for (let n = 1; n <= orden.length; n++) {
        const fecha = fechas[n - 1];
        const entregada = n <= g.entregadas;
        const rr = await db.runAsync('INSERT INTO rondas (grupo_id, numero, beneficiario_id, fecha, entregada_en) VALUES (?, ?, ?, ?, ?)', grupoId, n, orden[n - 1], fecha, entregada ? fecha : null);
        const rondaId = rr.lastInsertRowId;
        const enCurso = n === g.entregadas + 1;
        if (!entregada && !enCurso) continue;
        let total = 0;
        for (const [pi, p] of g.participantes.entries()) {
          if (g.faltan.some(([i, ronda]) => i === pi && ronda === n)) continue;
          if (enCurso && !g.pagaronActual.includes(pi)) continue;
          const atraso = g.tarde.find(([i, ronda]) => i === pi && ronda === n)?.[2] ?? 0;
          const fechaPago = atraso ? sumarDias(fecha, atraso) : sumarDias(fecha, -Math.floor(azar() * 3));
          if (fechaPago > hoy) continue;
          const monto = cuotaDe(g.monto, p.cupos ?? 1);
          total += monto;
          const metodo = METODOS[Math.floor(azar() * METODOS.length)].valor;
          const ra = await db.runAsync(
            'INSERT INTO aportes (ronda_id, participante_id, monto, fecha, pagado, metodo, registrado_en) VALUES (?, ?, ?, ?, 1, ?, ?)',
            rondaId,
            pids[pi],
            monto,
            fechaPago,
            metodo,
            `${fechaPago}T18:00:00.000Z`,
          );
          await db.runAsync('UPDATE aportes SET comprobante = ? WHERE id = ?', numeroComprobante(grupoId, n, ra.lastInsertRowId), ra.lastInsertRowId);
        }
        if (entregada) await db.runAsync('UPDATE rondas SET monto_entregado = ? WHERE id = ?', total, rondaId);
      }
    }
    await db.runAsync('INSERT INTO sesion (clave, valor) VALUES (?, ?)', MARCA, hoy);
  });
}

const MARCA_RECLAMOS = 'demo_reclamos';

/** Un reclamo de ejemplo de Jorge, ya en revisión, para ver el seguimiento en Ayuda (una sola vez). */
export async function sembrarReclamosDemo(db: SQLiteDatabase, hoy = hoyISO()): Promise<void> {
  if (await db.getFirstAsync('SELECT valor FROM sesion WHERE clave = ?', MARCA_RECLAMOS)) return;
  const p = await db.getFirstAsync<{ id: number; usuario_id: number }>("SELECT p.id, p.usuario_id FROM participantes p JOIN usuarios u ON u.id = p.usuario_id WHERE u.usuario = 'jorge' ORDER BY p.id LIMIT 1");
  await db.withTransactionAsync(async () => {
    if (p) {
      const creado = `${sumarDias(hoy, -3)}T14:00:00.000Z`;
      await db.runAsync(
        "INSERT INTO reclamos (participante_id, usuario_id, tema, detalle, estado, respuesta, creado_en, actualizado_en) VALUES (?, ?, 'pago', ?, 'en_revision', NULL, ?, ?)",
        p.id,
        p.usuario_id,
        'Pagué la ronda en efectivo en la feria y todavía no figura en mis pagos.',
        creado,
        `${sumarDias(hoy, -2)}T09:30:00.000Z`,
      );
    }
    await db.runAsync('INSERT INTO sesion (clave, valor) VALUES (?, ?)', MARCA_RECLAMOS, hoy);
  });
}
