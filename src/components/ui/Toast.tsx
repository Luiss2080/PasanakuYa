import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { espacios, fuentes, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { useReducirMovimiento } from './movimiento';

export type DatosToast = { id: number; texto: string; icono?: keyof typeof Ionicons.glyphMap; accion?: string; onAccion?: () => void };

/** Aviso breve que sube desde abajo y se va solo a los 4 s; puede llevar «Deshacer». */
export function Toast({ datos, onCerrar }: { datos: DatosToast | null; onCerrar: () => void }) {
  const reducir = useReducirMovimiento();
  const { bottom } = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState<DatosToast | null>(null);

  useEffect(() => {
    if (!datos) return;
    setVisible(datos);
    anim.setValue(0);
    const nativo = Platform.OS !== 'web';
    if (reducir) anim.setValue(1);
    else Animated.spring(anim, { toValue: 1, useNativeDriver: nativo, speed: 14, bounciness: 8 }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: reducir ? 0 : 220, useNativeDriver: nativo }).start(() => {
        setVisible(null);
        onCerrar();
      });
    }, 4000);
    return () => clearTimeout(t);
  }, [datos, anim, reducir, onCerrar]);

  if (!visible) return null;
  return (
    <View pointerEvents="box-none" style={[estilos.capa, { bottom: bottom + 112 }]}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={[estilos.toast, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }]}
      >
        <Ionicons name={visible.icono ?? 'checkmark-circle'} size={22} color={colores.claro} />
        <Text style={estilos.texto} numberOfLines={2}>
          {visible.texto}
        </Text>
        {visible.accion && visible.onAccion ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible.accion}
            onPress={() => {
              visible.onAccion?.();
              setVisible(null);
              onCerrar();
            }}
            hitSlop={8}
            style={estilos.boton}
          >
            <Text style={estilos.accion}>{visible.accion}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  capa: { position: 'absolute', left: espacios.l, right: espacios.l, alignItems: 'center', zIndex: 50 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.m,
    maxWidth: 520,
    width: '100%',
    backgroundColor: colores.oscuro,
    borderRadius: radios.boton,
    paddingVertical: 14,
    paddingHorizontal: espacios.l,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 14,
  },
  texto: { flex: 1, color: colores.blanco, fontSize: 14.5, fontFamily: fuentes.negrita },
  boton: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radios.pildora, backgroundColor: 'rgba(221,214,254,0.16)' },
  accion: { color: colores.claro, fontSize: 14, fontFamily: fuentes.extra },
});
