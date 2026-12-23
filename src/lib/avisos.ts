/**
 * Avisos de la app (la campana del inicio). Se calculan a partir de los datos del pasanaku y se guardan
 * con una clave estable: el mismo hecho no se repite y lo leído sigue leído al volver a calcular.
 */
import { diasEntre, fechaMedia, sumarDias } from './fechas';
import { formatearMonto } from './format';

export type TipoAviso = 'vencido' | 'por_vencer' | 'turno' | 'entrega' | 'reglas' | 'reclamo';

export type AvisoNuevo = { clave: string; tipo: TipoAviso; titulo: string; mensaje: string; ruta: string | null };

export const TIPOS_AVISO: Record<TipoAviso, { texto: string; icono: string; tono: 'peligro' | 'aviso' | 'exito' | 'marca' }> = {
  vencido: { texto: 'Atrasos', icono: 'alert-circle', tono: 'peligro' },
  por_vencer: { texto: 'Por vencer', icono: 'time', tono: 'aviso' },
  turno: { texto: 'Tu turno', icono: 'gift', tono: 'exito' },
  entrega: { texto: 'Entregas', icono: 'trophy', tono: 'exito' },
  reglas: { texto: 'Reglas', icono: 'document-text', tono: 'marca' },
  reclamo: { texto: 'Reclamos', icono: 'chatbubbles', tono: 'marca' },
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export type GrupoParaAvisos = {
  grupoId: number;
  nombre: string;
  /** Ronda en curso (la primera sin entregar). */
  actual: { id: number; numero: number; fecha: string; faltan: number; completa: boolean } | null;
  deudores: { nombre: string; rondas: number[]; monto: number }[];
};

/** Avisos del organizador: atrasos, rondas por vencer con aportes faltantes y pozos listos para entregar. */
export function avisosOrganizador(grupos: GrupoParaAvisos[], hoy: string, diasAntes: number): AvisoNuevo[] {
  const lista: AvisoNuevo[] = [];
  for (const g of grupos) {
    if (g.deudores.length) {
      const rondas = g.deudores.reduce((s, d) => s + d.rondas.length, 0);
      const monto = g.deudores.reduce((s, d) => s + d.monto, 0);
      lista.push({
        clave: `vencido:g${g.grupoId}:${rondas}`,
        tipo: 'vencido',
        titulo: `Aportes atrasados en ${g.nombre}`,
        mensaje: `${plural(g.deudores.length, 'persona debe', 'personas deben')} ${formatearMonto(monto)} (${plural(rondas, 'aporte', 'aportes')}).`,
        ruta: '/cobros',
      });
    }
    const a = g.actual;
    if (!a) continue;
    const dias = diasEntre(hoy, a.fecha);
    if (a.completa) {
      lista.push({ clave: `entrega:r${a.id}`, tipo: 'entrega', titulo: `Pozo listo en ${g.nombre}`, mensaje: `La ronda ${a.numero} ya juntó todos los aportes: puedes entregar el pozo.`, ruta: `/ronda/${a.id}` });
    } else if (a.faltan > 0 && dias >= 0 && dias <= diasAntes) {
      lista.push({
        clave: `por_vencer:r${a.id}`,
        tipo: 'por_vencer',
        titulo: `La ronda ${a.numero} de ${g.nombre} vence ${dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`}`,
        mensaje: `Faltan ${plural(a.faltan, 'aporte', 'aportes')}. Fecha límite: ${fechaMedia(a.fecha)}.`,
        ruta: `/ronda/${a.id}`,
      });
    }
  }
  return lista;
}

export type PasanakuParaAvisos = {
  participanteId: number;
  grupo: string;
  cuota: number;
  calendario: { numero: number; fecha: string; esYo: boolean; entregada: boolean; miEstado: 'a_tiempo' | 'atrasado' | 'pendiente' | 'vencido' }[];
  rondasDebo: number[];
  /** Versión de las reglas que falta aceptar, o null. */
  reglasPendientes: number | null;
};

/** Avisos del participante: lo que debe, el aporte por vencer, su turno de cobrar y reglas nuevas. */
export function avisosParticipante(lista: PasanakuParaAvisos[], hoy: string, diasAntes: number): AvisoNuevo[] {
  const avisos: AvisoNuevo[] = [];
  for (const m of lista) {
    const ruta = `/mi/${m.participanteId}`;
    if (m.rondasDebo.length) {
      avisos.push({
        clave: `vencido:p${m.participanteId}:${m.rondasDebo.join('-')}`,
        tipo: 'vencido',
        titulo: `Debes ${formatearMonto(m.cuota * m.rondasDebo.length)} en ${m.grupo}`,
        mensaje: `${m.rondasDebo.length === 1 ? 'La ronda' : 'Las rondas'} ${m.rondasDebo.join(', ')} ya ${m.rondasDebo.length === 1 ? 'venció' : 'vencieron'}. Págale al organizador.`,
        ruta,
      });
    }
    const proxima = m.calendario.find((c) => c.miEstado === 'pendiente');
    if (proxima) {
      const dias = diasEntre(hoy, proxima.fecha);
      if (dias >= 0 && dias <= diasAntes) {
        avisos.push({
          clave: `por_vencer:p${m.participanteId}:r${proxima.numero}`,
          tipo: 'por_vencer',
          titulo: `Tu aporte de ${m.grupo} vence ${dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`}`,
          mensaje: `Ronda ${proxima.numero}: ${formatearMonto(m.cuota)} hasta el ${fechaMedia(proxima.fecha)}.`,
          ruta,
        });
      }
    }
    const turno = m.calendario.find((c) => c.esYo && !c.entregada);
    if (turno) {
      const dias = diasEntre(hoy, turno.fecha);
      if (dias >= 0 && dias <= 7) {
        avisos.push({
          clave: `turno:p${m.participanteId}:r${turno.numero}`,
          tipo: 'turno',
          titulo: `¡Se acerca tu turno en ${m.grupo}!`,
          mensaje: `Recibes el pozo en la ronda ${turno.numero}, el ${fechaMedia(turno.fecha)}.`,
          ruta,
        });
      }
    }
    if (m.reglasPendientes != null) {
      avisos.push({ clave: `reglas:p${m.participanteId}:v${m.reglasPendientes}`, tipo: 'reglas', titulo: `Reglas nuevas en ${m.grupo}`, mensaje: 'El organizador actualizó las reglas: léelas y aceptalas.', ruta });
    }
  }
  return avisos;
}

export type ReclamoParaAvisos = { id: number; grupo: string; autor: string; tema: string; estado: string; respuesta: string | null };

/** Avisos por reclamos: al organizador cuando llega uno abierto; al participante cuando cambia su estado. */
export function avisosReclamos(reclamos: ReclamoParaAvisos[], rol: 'organizador' | 'participante'): AvisoNuevo[] {
  if (rol === 'organizador') {
    return reclamos
      .filter((r) => r.estado === 'abierto')
      .map((r) => ({ clave: `reclamo:${r.id}`, tipo: 'reclamo', titulo: `Reclamo de ${r.autor}`, mensaje: `${r.grupo}: ${r.tema}.`, ruta: '/reclamos' }));
  }
  return reclamos
    .filter((r) => r.estado !== 'abierto')
    .map((r) => ({
      clave: `reclamo:${r.id}:${r.estado}`,
      tipo: 'reclamo',
      titulo: r.estado === 'resuelto' ? 'Tu reclamo se resolvió' : 'Tu reclamo está en revisión',
      mensaje: r.respuesta ? `${r.grupo}: «${r.respuesta}»` : `${r.grupo}: ${r.tema}.`,
      ruta: '/reclamos',
    }));
}

export type Recordatorio = { id: string; titulo: string; mensaje: string; fecha: string };

/**
 * Notificaciones locales a programar en el teléfono: el aporte `diasAntes` días antes de su fecha y el
 * día del turno de cobrar. Solo las futuras (desde mañana), ordenadas por fecha.
 */
export function recordatoriosParticipante(lista: PasanakuParaAvisos[], hoy: string, diasAntes: number): Recordatorio[] {
  const res: Recordatorio[] = [];
  for (const m of lista) {
    for (const c of m.calendario) {
      if (c.miEstado === 'pendiente') {
        const dia = sumarDias(c.fecha, -diasAntes);
        if (diasEntre(hoy, dia) > 0) res.push({ id: `aporte-${m.participanteId}-${c.numero}`, titulo: `Tu aporte de ${m.grupo}`, mensaje: `Ronda ${c.numero}: ${formatearMonto(m.cuota)} vence el ${fechaMedia(c.fecha)}.`, fecha: dia });
      }
      if (c.esYo && !c.entregada && diasEntre(hoy, c.fecha) > 0) {
        res.push({ id: `turno-${m.participanteId}-${c.numero}`, titulo: `¡Hoy te toca el pozo de ${m.grupo}!`, mensaje: `Ronda ${c.numero}. Coordina la entrega con el organizador.`, fecha: c.fecha });
      }
    }
  }
  return res.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Recordatorios del organizador: la mañana del día límite de cada ronda en curso que no está completa. */
export function recordatoriosOrganizador(grupos: GrupoParaAvisos[], hoy: string): Recordatorio[] {
  return grupos
    .filter((g) => g.actual && !g.actual.completa && diasEntre(hoy, g.actual.fecha) > 0)
    .map((g) => ({ id: `ronda-${g.actual!.id}`, titulo: `Hoy vence la ronda ${g.actual!.numero} de ${g.nombre}`, mensaje: 'Revisa quién falta pagar y manda los recordatorios.', fecha: g.actual!.fecha }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Cuántos avisos sin leer hay. */
export const sinLeer = (avisos: { leido_en: string | null }[]) => avisos.filter((a) => !a.leido_en).length;
