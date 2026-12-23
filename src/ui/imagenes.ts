/**
 * Catálogo central de imágenes. Las pantallas piden las imágenes por nombre desde aquí, así un cambio de
 * archivo se hace en un solo lugar. Organización en assets/images/: marca/ (ícono, splash), cabeceras/,
 * decor/, ilustraciones/, vacios/ y categorias/ (catálogo de tipos de pasanaku).
 */
import type { ImageSourcePropType } from 'react-native';

export const imagenes = {
  logo: require('../../assets/images/marca/icon.png'),
  cabeceraLogin: require('../../assets/images/cabeceras/cabecera-login.png'),
  pieLogin: require('../../assets/images/cabeceras/pie-login.png'),
  cabeceraInicio: require('../../assets/images/cabeceras/cabecera-inicio.png'),
  curva: require('../../assets/images/decor/card-curve.png'),
  vacios: {
    pasanakus: require('../../assets/images/vacios/vacio-pasanakus.png'),
    participantes: require('../../assets/images/vacios/vacio-participantes.png'),
    aportes: require('../../assets/images/vacios/vacio-aportes.png'),
    cobros: require('../../assets/images/vacios/vacio-cobros.png'),
    busqueda: require('../../assets/images/vacios/vacio-busqueda.png'),
    comprobantes: require('../../assets/images/vacios/vacio-comprobantes.png'),
    enlace: require('../../assets/images/vacios/vacio-enlace.png'),
    notificaciones: require('../../assets/images/vacios/vacio-notificaciones.png'),
    favoritos: require('../../assets/images/vacios/vacio-favoritos.png'),
    ayuda: require('../../assets/images/vacios/vacio-ayuda.png'),
  },
  ilustraciones: {
    pozo: require('../../assets/images/ilustraciones/pozo.png'),
    sorteo: require('../../assets/images/ilustraciones/sorteo.png'),
    calendario: require('../../assets/images/ilustraciones/calendario.png'),
    comprobante: require('../../assets/images/ilustraciones/comprobante.png'),
    reglas: require('../../assets/images/ilustraciones/reglas.png'),
    respaldo: require('../../assets/images/ilustraciones/respaldo.png'),
    bienvenida: require('../../assets/images/ilustraciones/bienvenida.png'),
    onboarding: [
      require('../../assets/images/ilustraciones/onboarding-1.png'),
      require('../../assets/images/ilustraciones/onboarding-2.png'),
      require('../../assets/images/ilustraciones/onboarding-3.png'),
    ],
  },
} as const;

/** Catálogo de categorías del pasanaku: una ilustración por tipo de grupo. */
export const CATEGORIAS = [
  { valor: 'feria', texto: 'Feria', detalle: 'Comerciantes', imagen: require('../../assets/images/categorias/feria.png') },
  { valor: 'familia', texto: 'Familia', detalle: 'Parientes', imagen: require('../../assets/images/categorias/familia.png') },
  { valor: 'trabajo', texto: 'Trabajo', detalle: 'Compañeros', imagen: require('../../assets/images/categorias/trabajo.png') },
  { valor: 'amigos', texto: 'Amigos', detalle: 'De confianza', imagen: require('../../assets/images/categorias/amigos.png') },
  { valor: 'colegio', texto: 'Colegio', detalle: 'Padres del curso', imagen: require('../../assets/images/categorias/colegio.png') },
  { valor: 'barrio', texto: 'Barrio', detalle: 'Vecinos', imagen: require('../../assets/images/categorias/barrio.png') },
] as const satisfies readonly { valor: string; texto: string; detalle: string; imagen: ImageSourcePropType }[];

export const categoria = (valor: string) => CATEGORIAS.find((c) => c.valor === valor) ?? CATEGORIAS[5];

/** Proporciones (ancho ÷ alto) de las cabeceras. */
export const proporciones = { cabeceraLogin: 1536 / 977, cabeceraInicio: 1536 / 685, pieLogin: 1536 / 466, ilustracion: 800 / 500 } as const;
