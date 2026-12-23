import { Platform, StyleSheet, Text as TextoRN, TextInput as CampoRN, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from 'react-native';

import { useVista } from './vista';

/** Tipografía base de la app (Nunito). Los pesos se piden con fontFamily en cada estilo. */
export const FUENTE_BASE = 'Nunito_400Regular';

/** Agranda la letra (y su interlineado) según la preferencia «Tamaño de letra». */
function escalarEstilo(style: StyleProp<TextStyle>, escala: number): StyleProp<TextStyle> {
  if (escala === 1) return style;
  const plano = StyleSheet.flatten(style) || {};
  return [style, { fontSize: Math.round((plano.fontSize ?? 14) * escala * 2) / 2, ...(plano.lineHeight ? { lineHeight: Math.round(plano.lineHeight * escala) } : null) }];
}

export function Text({ style, ...resto }: TextProps) {
  const { escala } = useVista();
  return <TextoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, escalarEstilo(style, escala)]} />;
}

/** En web se quita el contorno negro del navegador al enfocar: el campo en píldora ya marca el foco. */
const sinContorno = Platform.OS === 'web' ? { outlineWidth: 0 } : null;

export function TextInput({ style, ...resto }: TextInputProps) {
  const { escala } = useVista();
  return <CampoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, sinContorno, escalarEstilo(style, escala)]} />;
}
