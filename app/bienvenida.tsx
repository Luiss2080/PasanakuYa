import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '../src/components/Texto';
import { BotonDegradado, Pulsa, useReducirMovimiento } from '../src/components/ui';
import { marcarBienvenida } from '../src/db/extras';
import { colores, NOMBRE } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

const PASOS = [
  { titulo: 'Junta el pozo entre todos', texto: 'Cada ronda todos ponen la misma cuota y uno, por turno, se lleva el pozo completo. Sin cuaderno y sin enredos.' },
  { titulo: 'Registra cada aporte', texto: 'Anota quién pagó, cuándo y cómo. Cada aporte genera su comprobante para mandar por WhatsApp.' },
  { titulo: 'Avisos a tiempo', texto: 'Te recordamos el aporte que vence y el día de tu turno de cobrar. Vos eliges cuántos días antes.' },
];

/** Bienvenida guiada de 3 pasos: la primera vez que se abre la app (o desde Ayuda). */
export default function Bienvenida() {
  const db = useSQLiteContext();
  const { repetir } = useLocalSearchParams<{ repetir?: string }>();
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const reducir = useReducirMovimiento();
  const ancho = Math.min(width, 560);
  const lista = useRef<ScrollViewInstance>(null);
  const x = useState(() => new Animated.Value(0))[0];
  const [pagina, setPagina] = useState(0);
  const ultima = pagina === PASOS.length - 1;

  async function terminar() {
    await marcarBienvenida(db).catch(console.error);
    if (repetir && router.canGoBack()) router.back();
    else router.replace('/login');
  }

  function ir(n: number) {
    lista.current?.scrollTo({ x: n * ancho, animated: !reducir });
    setPagina(n);
  }

  return (
    <View style={[estilos.raiz, { paddingTop: top + espacios.m, paddingBottom: bottom + espacios.l }]}>
      <View style={[estilos.arriba, { width: ancho }]}>
        <Text style={estilos.marca}>{NOMBRE}</Text>
        {!ultima ? (
          <Pulsa onPress={terminar} accessibilityLabel="Saltar la bienvenida" style={estilos.saltar}>
            <Text style={estilos.saltarTexto}>Saltar</Text>
          </Pulsa>
        ) : null}
      </View>

      <Animated.ScrollView
        ref={lista}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width: ancho, flexGrow: 0 }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: false })}
        onMomentumScrollEnd={(e) => setPagina(Math.round(e.nativeEvent.contentOffset.x / ancho))}
      >
        {PASOS.map((p, i) => {
          const rango = [(i - 1) * ancho, i * ancho, (i + 1) * ancho];
          return (
            <View key={p.titulo} style={[estilos.pagina, { width: ancho }]} accessibilityLabel={`Paso ${i + 1} de ${PASOS.length}: ${p.titulo}. ${p.texto}`}>
              <Animated.View
                style={{
                  opacity: reducir ? 1 : x.interpolate({ inputRange: rango, outputRange: [0.2, 1, 0.2], extrapolate: 'clamp' }),
                  transform: reducir ? [] : [{ scale: x.interpolate({ inputRange: rango, outputRange: [0.82, 1, 0.82], extrapolate: 'clamp' }) }, { translateY: x.interpolate({ inputRange: rango, outputRange: [24, 0, 24], extrapolate: 'clamp' }) }],
                }}
              >
                <Image source={imagenes.ilustraciones.onboarding[i]} style={{ width: ancho - 32, height: (ancho - 32) * 0.625 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              </Animated.View>
              <Text style={estilos.titulo}>{p.titulo}</Text>
              <Text style={estilos.texto}>{p.texto}</Text>
            </View>
          );
        })}
      </Animated.ScrollView>

      <View style={[estilos.abajo, { width: ancho }]}>
        <View style={estilos.puntos} accessibilityLabel={`Paso ${pagina + 1} de ${PASOS.length}`}>
          {PASOS.map((p, i) => (
            <Animated.View
              key={p.titulo}
              style={[
                estilos.punto,
                {
                  width: x.interpolate({ inputRange: [(i - 1) * ancho, i * ancho, (i + 1) * ancho], outputRange: [8, 26, 8], extrapolate: 'clamp' }),
                  backgroundColor: x.interpolate({ inputRange: [(i - 1) * ancho, i * ancho, (i + 1) * ancho], outputRange: [colores.claro, colores.secundario, colores.claro], extrapolate: 'clamp' }),
                },
              ]}
            />
          ))}
        </View>
        <BotonDegradado texto={ultima ? 'Empezar' : 'Siguiente'} icono={ultima ? 'rocket' : 'arrow-forward'} onPress={() => (ultima ? void terminar() : ir(pagina + 1))} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'space-between' },
  arriba: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: espacios.xl, minHeight: 44 },
  marca: { fontSize: 20, fontFamily: fuentes.extra, color: colores.secundario },
  saltar: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: neutros.blanco },
  saltarTexto: { fontSize: 14.5, fontFamily: fuentes.extra, color: colores.secundario },
  pagina: { alignItems: 'center', paddingHorizontal: espacios.l, gap: espacios.m },
  titulo: { fontSize: 26, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'center', marginTop: espacios.l, paddingHorizontal: espacios.l },
  texto: { fontSize: 16, color: neutros.gris, textAlign: 'center', lineHeight: 23, paddingHorizontal: espacios.xl },
  abajo: { paddingHorizontal: espacios.xl, gap: espacios.xl },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  punto: { height: 8, borderRadius: 4 },
});
