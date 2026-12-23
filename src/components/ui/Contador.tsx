import type { StyleProp, TextStyle } from 'react-native';

import { formatearMonto } from '../../lib/format';
import { Text } from '../Texto';
import { useProgreso } from './useProgreso';

type Props = {
  valor: number;
  /** Cómo se muestra el número; por defecto como monto en bolivianos. */
  formato?: (n: number) => string;
  style?: StyleProp<TextStyle>;
  duracion?: number;
  demora?: number;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
};

/** Número que cuenta desde cero hasta su valor al aparecer (montos del pozo, totales). */
export function Contador({ valor, formato = formatearMonto, style, duracion = 900, demora = 0, numberOfLines, adjustsFontSizeToFit }: Props) {
  const p = useProgreso({ duracion, demora, clave: valor });
  const actual = p >= 1 ? valor : Math.round(valor * p * 100) / 100;
  return (
    <Text style={style} numberOfLines={numberOfLines} adjustsFontSizeToFit={adjustsFontSizeToFit} accessibilityLabel={formato(valor)}>
      {formato(actual)}
    </Text>
  );
}
