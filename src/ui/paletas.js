/**
 * Paletas clara y oscura de PasanakuYa. Las usa tailwind.config.js (colores `noche-*` para las
 * variantes `dark:`) y la app (usePaleta) para los colores que van por `style` o en íconos.
 */
const claro = {
  fondo: '#F1F4F7',
  superficie: '#FFFFFF',
  suave: '#F5F3FF',
  linea: '#E2E8F0',
  tinta: '#0F172A',
  gris: '#64748B',
  marca: '#6D28D9',
  borde: '#DDD6FE',
};

/** Violeta casi negro: el texto claro sobre la superficie supera 12:1 de contraste y el gris 6:1. */
const oscuro = {
  fondo: '#0F0C1D',
  superficie: '#1A1530',
  suave: '#251E42',
  linea: '#332B52',
  tinta: '#EDEBFA',
  gris: '#A9A5C4',
  marca: '#C4B5FD',
  borde: '#4C3D7A',
};

module.exports = { claro, oscuro };
