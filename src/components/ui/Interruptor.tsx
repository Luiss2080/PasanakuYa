import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { colores } from '../../theme';
import { neutros } from '../../ui/tokens';
import { useReducirMovimiento } from './movimiento';

/** Interruptor con la perilla que se desliza con resorte (preferencias). */
export function Interruptor({ valor, onCambiar, etiqueta }: { valor: boolean; onCambiar: (v: boolean) => void; etiqueta: string }) {
  const reducir = useReducirMovimiento();
  const x = useState(() => new Animated.Value(valor ? 1 : 0))[0];
  useEffect(() => {
    if (reducir) x.setValue(valor ? 1 : 0);
    else Animated.spring(x, { toValue: valor ? 1 : 0, useNativeDriver: false, speed: 18, bounciness: 8 }).start();
  }, [valor, x, reducir]);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={etiqueta} accessibilityState={{ checked: valor }} onPress={() => onCambiar(!valor)} hitSlop={8}>
      <Animated.View style={[estilos.pista, { backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: [neutros.linea, colores.secundario] }) }]}>
        <Animated.View style={[estilos.perilla, { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] }]} />
      </Animated.View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pista: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  perilla: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
});
