/** Validación de los formularios de pasanaku y participante (RB-01, RB-02). */
import { esFechaValida } from './fechas';
import { validarTelefono } from './mensajes';
import { redondear, validarReglas } from './pasanaku';

// ---------- Formulario del grupo ----------

export type ErroresGrupo = Partial<Record<'nombre' | 'monto' | 'fechaInicio' | 'reglas', string>>;

export function validarGrupo(d: { nombre: string; monto: string; fechaInicio: string; reglas?: string }): { errores: ErroresGrupo; monto: number } {
  const errores: ErroresGrupo = {};
  const nombre = d.nombre.trim();
  if (!nombre) errores.nombre = 'Completa este campo';
  else if (nombre.length > 60) errores.nombre = 'Usa como máximo 60 caracteres';
  const monto = Number(d.monto.replace(/\./g, '').replace(',', '.'));
  if (!d.monto.trim()) errores.monto = 'Completa este campo';
  else if (!Number.isFinite(monto) || monto <= 0) errores.monto = 'Escribe un monto mayor a cero';
  else if (monto > 100000) errores.monto = 'El aporte parece demasiado alto';
  if (!d.fechaInicio.trim()) errores.fechaInicio = 'Completa este campo';
  else if (!esFechaValida(d.fechaInicio.trim())) errores.fechaInicio = 'Usa una fecha como 2026-12-31';
  if (d.reglas !== undefined && d.reglas.trim()) {
    const e = validarReglas(d.reglas);
    if (e) errores.reglas = e;
  }
  return { errores, monto: redondear(monto) };
}

export type ErroresParticipante = Partial<Record<'nombre' | 'telefono' | 'cupos', string>>;

export function validarParticipante(d: { nombre: string; telefono: string; cupos: number; nombresUsados: string[] }): ErroresParticipante {
  const errores: ErroresParticipante = {};
  const nombre = d.nombre.trim();
  if (!nombre) errores.nombre = 'Completa este campo';
  else if (nombre.length > 50) errores.nombre = 'Usa como máximo 50 caracteres';
  else if (d.nombresUsados.some((n) => n.trim().toLowerCase() === nombre.toLowerCase())) errores.nombre = 'Ya hay alguien con ese nombre en el grupo: agrega el apellido';
  const tel = validarTelefono(d.telefono);
  if (tel) errores.telefono = tel;
  if (!Number.isInteger(d.cupos) || d.cupos < 1 || d.cupos > 3) errores.cupos = 'Elige entre 1 y 3 cupos';
  return errores;
}
