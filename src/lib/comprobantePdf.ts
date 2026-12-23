import { formatearMonto } from './format';
import { fechaCorta } from './fechas';
import { textoMetodo } from './pasanaku';

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** HTML del comprobante para imprimirlo o guardarlo en PDF con expo-print. */
export function htmlComprobante(c: { numero: string; grupo: string; ronda: number; participante: string; monto: number; fecha: string; fechaLimite: string; metodo: string; aTiempo: boolean; organizador: string; nota: string | null }): string {
  const fila = (k: string, v: string) => `<tr><td class="k">${escapar(k)}</td><td class="v">${escapar(v)}</td></tr>`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Comprobante ${escapar(c.numero)}</title>
<style>
body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;margin:0;padding:32px;background:#f1f4f7}
.tarjeta{max-width:420px;margin:auto;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 4px 16px rgba(30,27,75,.08)}
.cab{background:linear-gradient(135deg,#6d28d9,#8b5cf6);color:#fff;padding:24px}
.cab h1{margin:0;font-size:22px}.cab p{margin:4px 0 0;opacity:.9}
.monto{font-size:34px;font-weight:800;color:#6d28d9;text-align:center;margin:20px 0 4px}
.estado{text-align:center;font-weight:700;color:${c.aTiempo ? '#15803d' : '#b45309'}}
table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:10px 24px;border-bottom:1px solid #e2e8f0;font-size:14px}
.k{color:#64748b}.v{text-align:right;font-weight:700}
.pie{text-align:center;color:#64748b;font-size:12px;padding:16px 24px 24px}
</style></head><body><div class="tarjeta">
<div class="cab"><h1>Comprobante de aporte</h1><p>${escapar(c.numero)} · PasanakuYa</p></div>
<div class="monto">${escapar(formatearMonto(c.monto))}</div>
<div class="estado">${c.aTiempo ? 'Pagado a tiempo' : 'Pagado fuera de fecha'}</div>
<table>${fila('Pasanaku', c.grupo)}${fila('Ronda', String(c.ronda))}${fila('Participante', c.participante)}${fila('Fecha de pago', fechaCorta(c.fecha))}${fila('Fecha límite', fechaCorta(c.fechaLimite))}${fila('Método', textoMetodo(c.metodo))}${fila('Recibió', c.organizador)}${c.nota ? fila('Nota', c.nota) : ''}</table>
<div class="pie">Comprobante generado sin conexión. Guárdalo como respaldo de tu aporte.</div>
</div></body></html>`;
}
