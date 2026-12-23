/** Piezas de interfaz propias del pasanaku: tarjeta de grupo, barra de avance, avatar, campo de fecha. */
import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';

import { cuando, esFechaValida, fechaLarga, fechaMedia, sumarDias } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';
import { ESTADOS_GRUPO, textoFrecuencia, type Resumen } from '../lib/pasanaku';
import { colores } from '../theme';
import { categoria } from '../ui/imagenes';
import { degradados, espacios, fuentes, neutros, radios, sombra } from '../ui/tokens';
import { Text } from './Texto';
import { Campo, Chips, FondoDegradado, Insignia, Pulsa, useProgreso } from './ui';

/** Barra de avance con degradado de marca. */
export function Progreso({ valor, alto = 10, claro }: { valor: number; alto?: number; claro?: boolean }) {
  const pct = Math.max(0, Math.min(1, valor));
  // La barra crece desde cero al aparecer.
  const crece = useProgreso({ duracion: 850, clave: pct });
  return (
    <View
      style={[estilos.pista, { height: alto, borderRadius: alto / 2 }, claro && { backgroundColor: 'rgba(255,255,255,0.25)' }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      {pct > 0 ? (
        <View style={{ width: `${Math.max(4, pct * 100) * crece}%`, height: alto, borderRadius: alto / 2, overflow: 'hidden' }}>
          <FondoDegradado colores={claro ? degradados.dorado : degradados.icono} direccion="horizontal" />
        </View>
      ) : null}
    </View>
  );
}

const TONOS_AVATAR = ['#8B5CF6', '#6D28D9', '#A855F7', '#7C3AED', '#C026D3', '#4F46E5'];

/** Círculo con iniciales y color estable por nombre. */
export function Avatar({ nombre, tamano = 44, resaltado }: { nombre: string; tamano?: number; resaltado?: boolean }) {
  const partes = nombre.trim().split(/\s+/);
  const iniciales = ((partes[0]?.[0] ?? '?') + (partes[1]?.[0] ?? '')).toUpperCase();
  const tono = TONOS_AVATAR[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % TONOS_AVATAR.length];
  return (
    <View
      style={[{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: tono, alignItems: 'center', justifyContent: 'center' }, resaltado && estilos.avatarResaltado]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={{ color: colores.blanco, fontFamily: fuentes.extra, fontSize: Math.round(tamano * 0.38) }}>{iniciales}</Text>
    </View>
  );
}

/** Imagen de la categoría en un círculo lila. */
export function ImagenCategoria({ valor, tamano = 52 }: { valor: string; tamano?: number }) {
  return (
    <View style={{ width: tamano, height: tamano, borderRadius: radios.icono, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Image source={categoria(valor).imagen} style={{ width: tamano - 6, height: tamano - 6 }} accessibilityIgnoresInvertColors />
    </View>
  );
}

type TarjetaProps = {
  nombre: string;
  categoria: string;
  monto: number;
  frecuencia: string;
  participantes: number;
  resumen: Resumen;
  onPress: () => void;
  /** Si se indica, muestra la estrella para marcar o quitar de favoritos. */
  favorito?: boolean;
  onFavorito?: () => void;
};

/** Tarjeta de un pasanaku: categoría, estado, pozo, ronda actual y avance. */
export function TarjetaPasanaku({ nombre, categoria: cat, monto, frecuencia, participantes, resumen: r, onPress, favorito, onFavorito }: TarjetaProps) {
  const estado = ESTADOS_GRUPO[r.estado];
  const hoy = hoyISO();
  const detalleRonda =
    r.estado === 'por_iniciar'
      ? 'Falta generar el calendario'
      : r.actual
        ? `Ronda ${r.actual.numero} de ${r.rondas} · ${cuando(r.actual.fecha, hoy)}`
        : `Terminado · ${r.rondas} rondas`;
  const tarjeta = (
    <Pulsa onPress={onPress} accessibilityLabel={`${nombre}, ${estado.texto}, ${detalleRonda}`} style={estilos.tarjeta}>
      <View style={estilos.tarjetaFila}>
        <ImagenCategoria valor={cat} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={estilos.tarjetaTitulo} numberOfLines={1}>
            {nombre}
          </Text>
          <Text style={estilos.tarjetaDetalle} numberOfLines={1}>
            {formatearMonto(monto)} {textoFrecuencia(frecuencia).toLowerCase()} · {participantes} {participantes === 1 ? 'persona' : 'personas'}
          </Text>
        </View>
        <Insignia texto={estado.texto} tono={estado.tono} />
        {onFavorito ? <View style={{ width: 26 }} /> : null}
      </View>
      <View style={estilos.tarjetaPozo}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.pozoEtiqueta}>Pozo por ronda</Text>
          <Text style={estilos.pozoValor}>{formatearMonto(r.pozo)}</Text>
        </View>
        {r.morosos > 0 ? <Insignia texto={`${r.morosos} con deuda`} tono="peligro" icono="alert-circle" /> : r.estado === 'en_curso' ? <Insignia texto="Al día" tono="exito" icono="checkmark-circle" /> : null}
      </View>
      <Progreso valor={r.progreso} />
      <View style={estilos.tarjetaPie}>
        <Ionicons name="calendar-outline" size={14} color={neutros.gris} />
        <Text style={estilos.tarjetaDetalle} numberOfLines={1}>
          {detalleRonda}
        </Text>
      </View>
    </Pulsa>
  );
  if (!onFavorito) return tarjeta;
  // La estrella va encima de la tarjeta, no dentro: un botón no puede contener otro.
  return (
    <View>
      {tarjeta}
      <Pulsa onPress={onFavorito} hitSlop={10} accessibilityLabel={favorito ? `Quitar ${nombre} de favoritos` : `Marcar ${nombre} como favorito`} accessibilityState={{ selected: !!favorito }} style={estilos.estrella}>
        <Ionicons name={favorito ? 'star' : 'star-outline'} size={22} color={favorito ? colores.dorado : neutros.gris} />
      </Pulsa>
    </View>
  );
}

/** Campo de fecha AAAA-MM-DD con atajos (hoy, ayer…) y la fecha escrita en palabras. */
export function CampoFecha({ etiqueta, valor, onCambiar, error, atajos = 'pasado' }: { etiqueta: string; valor: string; onCambiar: (v: string) => void; error?: string; atajos?: 'pasado' | 'futuro' }) {
  const hoy = hoyISO();
  const opciones =
    atajos === 'pasado'
      ? [
          { valor: hoy, texto: 'Hoy' },
          { valor: sumarDias(hoy, -1), texto: 'Ayer' },
          { valor: sumarDias(hoy, -2), texto: 'Anteayer' },
        ]
      : [
          { valor: hoy, texto: 'Hoy' },
          { valor: sumarDias(hoy, 7), texto: 'En una semana' },
          { valor: sumarDias(hoy, 14), texto: 'En 2 semanas' },
        ];
  const valida = esFechaValida(valor);
  return (
    <View style={{ gap: espacios.s }}>
      <Campo
        etiqueta={etiqueta}
        icono="calendar"
        placeholder="AAAA-MM-DD"
        value={valor}
        onChangeText={onCambiar}
        error={error}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        ayuda={valida ? `${fechaLarga(valor)} (${fechaMedia(valor)})` : 'Formato año-mes-día, por ejemplo 2026-12-31'}
      />
      <Chips opciones={opciones} valor={opciones.some((o) => o.valor === valor) ? valor : null} onCambiar={onCambiar} etiqueta={`Atajos de ${etiqueta}`} />
    </View>
  );
}

/** Dato grande con ícono para los resúmenes (como el saldo de CrucePass). */
export function DatoChip({ icono, etiqueta, valor, tono }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; valor: string; tono?: 'peligro' | 'exito' }) {
  const color = tono === 'peligro' ? colores.peligro : tono === 'exito' ? colores.exito : colores.secundario;
  return (
    <View style={estilos.chip} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Ionicons name={icono} size={20} color={color} />
      <View style={{ flexShrink: 1 }}>
        <Text style={estilos.chipEtiqueta} numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text style={[estilos.chipValor, tono ? { color } : null]} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  estrella: { position: 'absolute', top: 31, right: 16 },
  pista: { backgroundColor: neutros.fondoClaro, overflow: 'hidden' },
  avatarResaltado: { borderWidth: 3, borderColor: colores.dorado },
  tarjeta: { backgroundColor: neutros.blanco, borderRadius: radios.tarjeta, padding: espacios.l, gap: espacios.m, ...sombra },
  tarjetaFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  tarjetaTitulo: { fontSize: 17, fontFamily: fuentes.extra, color: neutros.tinta },
  tarjetaDetalle: { fontSize: 13, color: neutros.gris, flexShrink: 1 },
  tarjetaPozo: { flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  pozoEtiqueta: { fontSize: 12, color: neutros.gris },
  pozoValor: { fontSize: 22, fontFamily: fuentes.extra, color: colores.secundario },
  tarjetaPie: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacios.s, backgroundColor: neutros.fondoClaro, borderRadius: radios.pildora, paddingVertical: 10, paddingHorizontal: 14 },
  chipEtiqueta: { fontSize: 12, color: neutros.gris },
  chipValor: { fontSize: 14.5, fontFamily: fuentes.extra, color: neutros.tinta },
});
