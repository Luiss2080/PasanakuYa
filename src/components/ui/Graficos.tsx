import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { arcos, maximo, type Barra, type Porcion } from '../../lib/estadisticas';
import { colores } from '../../theme';
import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';
import { useProgreso } from './useProgreso';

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
  const max = maximo(barras);
  const ancho = 100 / Math.max(barras.length, 1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${etiqueta}: ${barras.map((b) => `${b.etiqueta} ${formato(b.valor)}`).join(', ')}`}>
      <View style={[estilos.barras, { height: alto + 22 }]}>
        {barras.map((b, i) => {
          const h = Math.max(4, (b.valor / max) * alto * Math.min(1, p * 1.15 - i * 0.02));
          const meta = b.meta ? (b.meta / max) * alto : 0;
          return (
            <View key={b.clave} style={[estilos.columna, { width: `${ancho}%` }]}>
              <Text style={[estilos.valor, b.resaltada && { color: colores.secundario }]} numberOfLines={1}>
                {formato(b.valor)}
              </Text>
              <View style={{ height: alto, justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
                {meta ? <View style={[estilos.meta, { height: meta }]} /> : null}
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
              <Text style={[estilos.eje, b.resaltada && { color: colores.secundario, fontFamily: fuentes.extra }]}>{b.etiqueta}</Text>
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
  const r = (tamano - grosor) / 2;
  const c = 2 * Math.PI * r;
  const a = arcos(porciones);
  return (
    <View style={estilos.dona} accessible accessibilityRole="image" accessibilityLabel={`${centro} ${subCentro ?? ''}. ${porciones.map((x) => `${x.texto}: ${x.valor}`).join(', ')}`}>
      <View style={{ width: tamano, height: tamano }}>
        {/* Se gira la vista (no el grupo SVG) para empezar arriba: en web `origin` da un aviso de DOM. */}
        <Svg width={tamano} height={tamano} style={{ transform: [{ rotate: '-90deg' }] }}>
          <G>
            <Circle cx={tamano / 2} cy={tamano / 2} r={r} stroke={colores.crema} strokeWidth={grosor} fill="none" />
            {porciones.map((x, i) => {
              const inicio = a[i].inicio * p;
              const largo = Math.max(0, (a[i].fin - a[i].inicio) * p * c - (porciones.length > 1 ? 2 : 0));
              return <Circle key={x.clave} cx={tamano / 2} cy={tamano / 2} r={r} stroke={x.color} strokeWidth={grosor} fill="none" strokeDasharray={`${largo} ${c}`} strokeDashoffset={-inicio * c} strokeLinecap="butt" />;
            })}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, estilos.centro]}>
          <Text style={estilos.centroTexto}>{centro}</Text>
          {subCentro ? <Text style={estilos.subCentro}>{subCentro}</Text> : null}
        </View>
      </View>
      <View style={{ flex: 1, gap: espacios.s }}>
        {porciones.map((x) => (
          <View key={x.clave} style={estilos.leyenda}>
            <View style={[estilos.punto, { backgroundColor: x.color }]} />
            <Text style={estilos.leyendaTexto}>{x.texto}</Text>
            <Text style={estilos.leyendaValor}>{x.valor}</Text>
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
    <View style={estilos.pista}>
      <View style={[estilos.relleno, { width: `${Math.max(0, Math.min(1, valor)) * p * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  barras: { flexDirection: 'row', alignItems: 'flex-end' },
  columna: { alignItems: 'center', gap: 4 },
  valor: { fontSize: 11, fontFamily: fuentes.negrita, color: neutros.gris },
  meta: { position: 'absolute', bottom: 0, width: 22, borderRadius: 8, backgroundColor: colores.crema, borderWidth: 1, borderColor: colores.claro, borderStyle: 'dashed' },
  eje: { fontSize: 12, fontFamily: fuentes.negrita, color: neutros.gris },
  dona: { flexDirection: 'row', alignItems: 'center', gap: espacios.l },
  centro: { alignItems: 'center', justifyContent: 'center' },
  centroTexto: { fontSize: 26, fontFamily: fuentes.extra, color: neutros.tinta },
  subCentro: { fontSize: 12, color: neutros.gris, fontFamily: fuentes.negrita },
  leyenda: { flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  punto: { width: 12, height: 12, borderRadius: 6 },
  leyendaTexto: { flex: 1, fontSize: 13.5, color: neutros.tinta, fontFamily: fuentes.media },
  leyendaValor: { fontSize: 14, fontFamily: fuentes.extra, color: neutros.tinta },
  pista: { height: 10, borderRadius: 5, backgroundColor: colores.crema, overflow: 'hidden' },
  relleno: { height: 10, borderRadius: 5 },
});
