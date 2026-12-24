/** Teléfonos, WhatsApp y textos que se comparten (comprobante, recordatorio, resumen). */
import { formatearMonto } from './format';
import { textoFrecuencia, textoMetodo, type Resumen } from './pasanaku';

// ---------- Teléfonos y WhatsApp ----------

/** Deja solo dígitos y agrega el 591 de Bolivia a los celulares de 8 dígitos. */
export function normalizarTelefono(telefono: string | null | undefined): string | null {
  const digitos = (telefono ?? '').replace(/\D/g, '');
  if (!digitos) return null;
  if (digitos.length === 8 && /^[67]/.test(digitos)) return `591${digitos}`;
  return digitos;
}

export function validarTelefono(telefono: string): string | null {
  const t = telefono.trim();
  if (!t) return null;
  const digitos = t.replace(/[\s()+-]/g, '');
  if (!/^\d+$/.test(digitos)) return 'Usa solo números, espacios o el signo +';
  if (/^[67]\d{7}$/.test(digitos) || /^591[67]\d{7}$/.test(digitos)) return null;
  return 'Escribe un celular de 8 dígitos (por ejemplo 71234567)';
}

export function enlaceWhatsapp(telefono: string | null | undefined, texto: string): string {
  const numero = normalizarTelefono(telefono);
  return `https://wa.me/${numero ?? ''}?text=${encodeURIComponent(texto)}`;
}

/** Oculta el teléfono: 71234567 -> 7123••67. */
export function ocultarTelefono(telefono: string | null | undefined): string {
  const t = (telefono ?? '').replace(/\D/g, '');
  if (t.length < 6) return '••••';
  return `${t.slice(0, 4)}••${t.slice(-2)}`;
}

// ---------- Comprobantes y mensajes ----------

const rellenar = (n: number, largo: number) => String(n).padStart(largo, '0');

export function numeroComprobante(grupoId: number, ronda: number, aporteId: number): string {
  return `PK-${rellenar(grupoId, 3)}-${rellenar(ronda, 2)}-${rellenar(aporteId, 5)}`;
}

export function textoComprobante(c: { numero: string; grupo: string; ronda: number; participante: string; monto: number; fecha: string; metodo: string; aTiempo: boolean; organizador: string }): string {
  return [
    `Comprobante ${c.numero}`,
    `Pasanaku: ${c.grupo}`,
    `Ronda ${c.ronda} · ${c.participante}`,
    `Aporte: ${formatearMonto(c.monto)} (${textoMetodo(c.metodo)})`,
    `Fecha: ${c.fecha.split('-').reverse().join('/')} · ${c.aTiempo ? 'a tiempo' : 'fuera de fecha'}`,
    `Recibió: ${c.organizador}`,
    '— Enviado con PasanakuYa',
  ].join('\n');
}

export function textoRecordatorio(d: { nombre: string; grupo: string; rondas: number[]; monto: number }): string {
  const rondas = d.rondas.length === 1 ? `la ronda ${d.rondas[0]}` : `las rondas ${d.rondas.join(', ')}`;
  return `Hola ${d.nombre.split(' ')[0]}, te recordamos que del pasanaku «${d.grupo}» quedó pendiente ${rondas}: ${formatearMonto(d.monto)}. ¡Gracias por ponerte al día!`;
}

export function textoResumen(d: { grupo: string; monto: number; frecuencia: string; resumen: Resumen; proximas: { numero: number; fecha: string; nombre: string }[] }): string {
  const r = d.resumen;
  const lineas = [
    `Pasanaku «${d.grupo}»`,
    `Aporte ${formatearMonto(d.monto)} ${textoFrecuencia(d.frecuencia).toLowerCase()} · Pozo ${formatearMonto(r.pozo)}`,
    `Avance: ${r.entregadas} de ${r.rondas} rondas entregadas`,
  ];
  if (r.actual) lineas.push(`Ronda actual: ${r.actual.numero} · recaudado ${formatearMonto(r.recaudadoActual)} de ${formatearMonto(r.pozo)}`);
  if (d.proximas.length) {
    lineas.push('', 'Próximos turnos:');
    for (const p of d.proximas) lineas.push(`• Ronda ${p.numero} (${p.fecha.split('-').reverse().join('/')}): ${p.nombre}`);
  }
  lineas.push('', r.morosos ? `Hay ${r.morosos} ${r.morosos === 1 ? 'persona' : 'personas'} con aportes pendientes.` : '¡Todos al día!');
  return lineas.join('\n');
}
