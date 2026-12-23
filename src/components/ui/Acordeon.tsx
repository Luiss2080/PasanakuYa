import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { espacios, fuentes, neutros, radios, sombra } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { useReducirMovimiento } from './movimiento';
import { Pulsa } from './Pulsa';

type Props = {
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  abierto: boolean;
  onAlternar: () => void;
  children: ReactNode;
  variante?: 'marca' | 'oscuro';
};

/** Tarjeta que se despliega con la flecha girando y el contenido entrando con fundido (preguntas frecuentes). */
export function Acordeon({ titulo, icono, abierto, onAlternar, children, variante = 'marca' }: Props) {
  const reducir = useReducirMovimiento();
  const giro = useState(() => new Animated.Value(abierto ? 1 : 0))[0];
  useEffect(() => {
    if (reducir) {
      giro.setValue(abierto ? 1 : 0);
      return;
    }
    Animated.timing(giro, { toValue: abierto ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [abierto, giro, reducir]);

  return (
    <View style={[estilos.tarjeta, abierto && estilos.abierta]}>
      <Pulsa onPress={onAlternar} accessibilityLabel={titulo} accessibilityState={{ expanded: abierto }} style={estilos.cabeza}>
        <IconoMarca icono={icono} tamano={44} variante={variante} />
        <Text style={estilos.titulo}>{titulo}</Text>
        <Animated.View style={{ transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Ionicons name="chevron-down" size={22} color={neutros.gris} />
        </Animated.View>
      </Pulsa>
      {abierto ? (
        <Animated.View style={[estilos.cuerpo, { opacity: giro, transform: [{ translateY: giro.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }]}>{children}</Animated.View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: neutros.blanco, borderRadius: radios.tarjeta, ...sombra },
  abierta: { borderWidth: 1.5, borderColor: colores.claro },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, padding: espacios.m, minHeight: 68 },
  titulo: { flex: 1, fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  cuerpo: { paddingHorizontal: espacios.l, paddingBottom: espacios.l, marginTop: -espacios.xs },
});
