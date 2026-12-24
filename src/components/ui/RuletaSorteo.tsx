import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, G, Path, Text as TextoSvg } from 'react-native-svg';

import { colores } from '../../theme';
import { fuentes } from '../../ui/tokens';
import { Text } from '../Texto';
import { useReducirMovimiento } from './movimiento';
import { usePaleta } from '../vista';

const TONOS = ['#6D28D9', '#8B5CF6', '#4C1D95', '#A78BFA', '#7C3AED', '#C4B5FD'];

type Props = {
  /** Nombres de quienes entran al sorteo (uno por porción). */
  nombres: string[];
  /** Posición en `nombres` de quien sale primero: la ruleta se detiene en esa porción. */
  ganador: number;
  onTerminar: () => void;
  tamano?: number;
};

const iniciales = (n: string) => {
  const p = n.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '?') + (p[1]?.[0] ?? '')).toUpperCase();
};

/** Punto del borde a `grados` (0 arriba, en sentido horario). */
function punto(c: number, r: number, grados: number) {
  const a = (grados * Math.PI) / 180;
  return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
}

/**
 * Ruleta del sorteo de turnos: gira unas vueltas y se detiene en quien cobra primero.
 * Con «reducir movimiento» no gira: muestra el resultado al instante. Para sortear de nuevo,
 * se vuelve a montar con otra `key`.
 */
export function RuletaSorteo({ nombres, ganador, onTerminar, tamano = 240 }: Props) {
  const reducir = useReducirMovimiento();
  const pal = usePaleta();
  const [giro] = useState(() => new Animated.Value(0));
  const [termino, setTermino] = useState(false);
  const alTerminar = useRef(onTerminar);
  useEffect(() => {
    alTerminar.current = onTerminar;
  }, [onTerminar]);

  const n = Math.max(nombres.length, 1);
  const paso = 360 / n;
  // La flecha está arriba: la porción ganadora tiene que quedar centrada en 0°.
  const final = 360 * 5 + (360 - (ganador + 0.5) * paso);

  useEffect(() => {
    if (reducir) {
      giro.setValue(1);
      alTerminar.current();
      return;
    }
    const animacion = Animated.timing(giro, { toValue: 1, duration: 2600, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    animacion.start(({ finished }) => {
      if (!finished) return;
      setTermino(true);
      alTerminar.current();
    });
    return () => animacion.stop();
  }, [reducir, giro]);
  const girando = !termino && !reducir;

  const c = tamano / 2;
  const r = c - 6;
  const rotacion = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${final}deg`] });

  return (
    <View className="items-center gap-[12px]" accessibilityLiveRegion="polite" accessibilityLabel={girando ? 'Sorteando los turnos' : `Primer turno: ${nombres[ganador] ?? ''}`}>
      <View style={{ width: tamano, height: tamano + 14 }}>
        <Animated.View style={{ position: 'absolute', top: 14, width: tamano, height: tamano, transform: [{ rotate: rotacion }] }}>
          <Svg width={tamano} height={tamano}>
            <Circle cx={c} cy={c} r={r + 4} fill={colores.profundo} />
            {nombres.map((nombre, i) => {
              const a = punto(c, r, i * paso);
              const b = punto(c, r, (i + 1) * paso);
              const medio = (i + 0.5) * paso;
              const t = punto(c, r * 0.68, medio);
              const grande = paso > 180 ? 1 : 0;
              const d = n === 1 ? `M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c - 0.01} ${c - r} Z` : `M ${c} ${c} L ${a.x} ${a.y} A ${r} ${r} 0 ${grande} 1 ${b.x} ${b.y} Z`;
              const tono = TONOS[i % TONOS.length];
              const claro = tono === '#A78BFA' || tono === '#C4B5FD';
              return (
                <G key={i}>
                  <Path d={d} fill={tono} stroke={colores.blanco} strokeWidth={2} />
                  <TextoSvg x={t.x} y={t.y + 5} fill={claro ? colores.oscuro : colores.blanco} fontSize={n > 10 ? 11 : 14} fontFamily={fuentes.extra} fontWeight="800" textAnchor="middle" transform={`rotate(${medio} ${t.x} ${t.y})`}>
                    {iniciales(nombre)}
                  </TextoSvg>
                </G>
              );
            })}
            <Circle cx={c} cy={c} r={24} fill={colores.blanco} stroke={colores.claro} strokeWidth={3} />
          </Svg>
        </Animated.View>
        <View className="absolute left-0 right-0 top-0 items-center" pointerEvents="none">
          <Ionicons name="caret-down" size={34} color={colores.dorado} />
        </View>
        <View className="absolute items-center justify-center" style={{ left: c - 16, top: 14 + c - 16, width: 32, height: 32 }} pointerEvents="none">
          <Ionicons name="shuffle" size={20} color={pal.marca} />
        </View>
      </View>
      <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta text-center">{girando ? 'Sorteando…' : `Primer turno: ${nombres[ganador] ?? ''}`}</Text>
    </View>
  );
}
