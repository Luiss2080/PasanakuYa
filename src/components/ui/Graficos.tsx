import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { arcos, maximo, type Barra, type Porcion } from '../../lib/estadisticas';
import { colores } from '../../theme';
import { fuentes } from '../../ui/tokens';
import { Text } from '../Texto';
import { useProgreso } from './useProgreso';
import { usePaleta } from '../vista';

type PropsBarras = {
  barras: Barra[];
  alto?: number;
  /** Texto del valor arriba de cada barra. */
  formato?: (n: number) => string;
  /** Descripción para lectores de pantalla. */
  etiqueta: string;
};

/** Barras verticales que crecen al aparecer; la meta (pozo) se dibuja de fondo y la resaltada en violeta. */
export function GraficoBarras({ barras, alto = 150, formato = (n) => String(Math.round(n)), etiqueta }: PropsBarras) {
  const p = useProgreso({ duracion: 900, clave: barras.length });
  const pal = usePaleta();
  const max = maximo(barras);
  const ancho = 100 / Math.max(barras.length, 1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${etiqueta}: ${barras.map((b) => `${b.etiqueta} ${formato(b.valor)}`).join(', ')}`}>
      <View className="flex-row items-end" style={{ height: alto + 22 }}>
        {barras.map((b, i) => {
          const h = Math.max(4, (b.valor / max) * alto * Math.min(1, p * 1.15 - i * 0.02));
          const meta = b.meta ? (b.meta / max) * alto : 0;
          return (
            <View key={b.clave} className="items-center gap-[4px]" style={{ width: `${ancho}%` }}>
              <Text className="text-[11px] font-negrita text-gris dark:text-noche-gris" style={b.resaltada && { color: pal.marca }} numberOfLines={1}>
                {formato(b.valor)}
              </Text>
              <View className="justify-end items-center w-full" style={{ height: alto }}>
                {meta ? <View className="absolute bottom-0 w-[22px] rounded-[8px] bg-crema dark:bg-noche-suave border border-claro dark:border-noche-borde border-dashed" style={{ height: meta }} /> : null}
                <Svg width={22} height={Math.max(h, 0)} style={{ position: 'absolute', bottom: 0 }}>
                  <Defs>
                    <LinearGradient id={`g${i}`} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={b.resaltada ? colores.primario : '#c4b5fd'} />
                      <Stop offset="1" stopColor={b.resaltada ? colores.secundario : '#a78bfa'} />
                    </LinearGradient>
                  </Defs>
                  <Rect x={0} y={0} width={22} height={Math.max(h, 0)} rx={8} fill={`url(#g${i})`} />
                </Svg>
              </View>
              <Text className="text-[12px] font-negrita text-gris dark:text-noche-gris" style={b.resaltada && { color: pal.marca, fontFamily: fuentes.extra }}>{b.etiqueta}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

type PropsDona = {
  porciones: Porcion[];
  tamano?: number;
  grosor?: number;
  /** Texto grande del centro (por ejemplo «92 %»). */
  centro: string;
  subCentro?: string;
};

/** Dona que se dibuja girando al aparecer, con leyenda. */
export function GraficoDona({ porciones, tamano = 150, grosor = 18, centro, subCentro }: PropsDona) {
  const p = useProgreso({ duracion: 1100, clave: porciones.length });
  const pal = usePaleta();
  const r = (tamano - grosor) / 2;
  const c = 2 * Math.PI * r;
  const a = arcos(porciones);
  return (
    <View className="flex-row items-center gap-[16px]" accessible accessibilityRole="image" accessibilityLabel={`${centro} ${subCentro ?? ''}. ${porciones.map((x) => `${x.texto}: ${x.valor}`).join(', ')}`}>
      <View style={{ width: tamano, height: tamano }}>
        {/* Se gira la vista (no el grupo SVG) para empezar arriba: en web `origin` da un aviso de DOM. */}
        <Svg width={tamano} height={tamano} style={{ transform: [{ rotate: '-90deg' }] }}>
          <G>
            <Circle cx={tamano / 2} cy={tamano / 2} r={r} stroke={pal.suave} strokeWidth={grosor} fill="none" />
            {porciones.map((x, i) => {
              const inicio = a[i].inicio * p;
              const largo = Math.max(0, (a[i].fin - a[i].inicio) * p * c - (porciones.length > 1 ? 2 : 0));
              return <Circle key={x.clave} cx={tamano / 2} cy={tamano / 2} r={r} stroke={x.color} strokeWidth={grosor} fill="none" strokeDasharray={`${largo} ${c}`} strokeDashoffset={-inicio * c} strokeLinecap="butt" />;
            })}
          </G>
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-[26px] font-extra text-tinta dark:text-noche-tinta">{centro}</Text>
          {subCentro ? <Text className="text-[12px] text-gris dark:text-noche-gris font-negrita">{subCentro}</Text> : null}
        </View>
      </View>
      <View className="flex-1 gap-[8px]">
        {porciones.map((x) => (
          <View key={x.clave} className="flex-row items-center gap-[8px]">
            <View className="w-[12px] h-[12px] rounded-[6px]" style={{ backgroundColor: x.color }} />
            <Text className="flex-1 text-[13.5px] text-tinta dark:text-noche-tinta font-media">{x.texto}</Text>
            <Text className="text-[14px] font-extra text-tinta dark:text-noche-tinta">{x.valor}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Barra horizontal de avance que crece al aparecer (ranking de puntualidad, por pasanaku). */
export function BarraAvance({ valor, color = colores.secundario, demora = 0 }: { valor: number; color?: string; demora?: number }) {
  const p = useProgreso({ duracion: 800, demora });
  return (
    <View className="h-[10px] rounded-[5px] bg-crema dark:bg-noche-suave overflow-hidden">
      <View className="h-[10px] rounded-[5px]" style={{ width: `${Math.max(0, Math.min(1, valor)) * p * 100}%`, backgroundColor: color }} />
    </View>
  );
}
