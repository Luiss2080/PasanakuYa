/**
 * Tokens de diseño de PasanakuYa (fórmula CrucePass) para NativeWind.
 * Son los mismos valores de src/theme.ts y src/ui/tokens.ts: cambiar un color es tocar los dos archivos.
 */
const { oscuro } = require('./src/ui/paletas');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // El tema lo elige la app (Preferencias), no el sistema: evita que NativeWind siga el modo oscuro del navegador.
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Marca: morado #6D28D9 y su paleta.
        marca: '#6D28D9',
        primario: '#8B5CF6',
        profundo: '#4C1D95',
        claro: '#DDD6FE',
        crema: '#F5F3FF',
        dorado: '#F59E0B',
        // Superficies y texto
        fondo: '#F8FAFC',
        'fondo-claro': '#F1F4F7',
        suave: '#F1F5F9',
        oscuro: '#1E1B4B',
        tinta: '#0F172A',
        gris: '#64748B',
        linea: '#E2E8F0',
        // Estados
        exito: '#16A34A',
        aviso: '#D97706',
        peligro: '#DC2626',
        // Paleta oscura (tema «Oscuro»): se usa con las variantes dark:, por ejemplo dark:bg-noche-superficie.
        noche: oscuro,
      },
      borderRadius: {
        tarjeta: '24px',
        boton: '18px',
        campo: '16px',
        icono: '14px',
        pildora: '999px',
      },
      boxShadow: {
        // Sombra de hojas y tarjetas de CrucePass: 0 4 16 al 7 %.
        hoja: '0 4px 16px rgba(30, 27, 75, 0.07)',
        boton: '0 6px 12px rgba(109, 40, 217, 0.28)',
        barra: '0 6px 16px rgba(30, 27, 75, 0.25)',
      },
      fontFamily: {
        nunito: ['Nunito_400Regular'],
        media: ['Nunito_600SemiBold'],
        negrita: ['Nunito_700Bold'],
        extra: ['Nunito_800ExtraBold'],
      },
      spacing: { xs: '4px', s: '8px', m: '12px', l: '16px', xl: '20px', xxl: '24px' },
      maxWidth: { contenido: '920px' },
    },
  },
  plugins: [],
};
