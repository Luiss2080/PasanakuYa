/** Piezas de interfaz propias del pasanaku: tarjeta de grupo, barra de avance, avatar, campo de fecha. */
import { Ionicons } from '@expo/vector-icons';
import { Image, View } from 'react-native';

import { cuando, esFechaValida, fechaLarga, fechaMedia, sumarDias } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';
import { ESTADOS_GRUPO, textoFrecuencia, type Resumen } from '../lib/pasanaku';
import { colores } from '../theme';
import { categoria } from '../ui/imagenes';
import { degradados } from '../ui/tokens';
import { Text } from './Texto';
import { Campo, Chips, FondoDegradado, Insignia, Pulsa, useProgreso } from './ui';
import { usePaleta } from './vista';

/** Barra de avance con degradado de marca. */
export function Progreso({ valor, alto = 10, claro }: { valor: number; alto?: number; claro?: boolean }) {
  const pct = Math.max(0, Math.min(1, valor));
  // La barra crece desde cero al aparecer.
  const crece = useProgreso({ duracion: 850, clave: pct });
  return (
    <View
      className="bg-fondo-claro dark:bg-noche-fondo overflow-hidden" style={[{ height: alto, borderRadius: alto / 2 }, claro && { backgroundColor: 'rgba(255,255,255,0.25)' }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
    >
      {pct > 0 ? (
        <View className="overflow-hidden" style={{ width: `${Math.max(4, pct * 100) * crece}%`, height: alto, borderRadius: alto / 2 }}>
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
      className={`${resaltado ? 'border-[3px] border-dorado' : ''}`} style={{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: tono, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text className="text-white font-extra" style={{ fontSize: Math.round(tamano * 0.38) }}>{iniciales}</Text>
    </View>
  );
}

/** Imagen de la categoría en un círculo lila. */
export function ImagenCategoria({ valor, tamano = 52 }: { valor: string; tamano?: number }) {
  return (
    <View className="rounded-icono bg-crema dark:bg-noche-suave items-center justify-center overflow-hidden" style={{ width: tamano, height: tamano }}>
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
  const pal = usePaleta();
  const hoy = hoyISO();
  const detalleRonda =
    r.estado === 'por_iniciar'
      ? 'Falta generar el calendario'
      : r.actual
        ? `Ronda ${r.actual.numero} de ${r.rondas} · ${cuando(r.actual.fecha, hoy)}`
        : `Terminado · ${r.rondas} rondas`;
  const tarjeta = (
    <Pulsa onPress={onPress} accessibilityLabel={`${nombre}, ${estado.texto}, ${detalleRonda}`} className="bg-white dark:bg-noche-superficie rounded-tarjeta p-[16px] gap-[12px] shadow-hoja">
      <View className="flex-row items-center gap-[12px]">
        <ImagenCategoria valor={cat} />
        <View className="flex-1 gap-[2px]">
          <Text className="text-[17px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
            {nombre}
          </Text>
          <Text className="text-[13px] text-gris dark:text-noche-gris shrink" numberOfLines={1}>
            {formatearMonto(monto)} {textoFrecuencia(frecuencia).toLowerCase()} · {participantes} {participantes === 1 ? 'persona' : 'personas'}
          </Text>
        </View>
        <Insignia texto={estado.texto} tono={estado.tono} />
        {onFavorito ? <View className="w-[26px]" /> : null}
      </View>
      <View className="flex-row items-center gap-[8px]">
        <View className="flex-1">
          <Text className="text-[12px] text-gris dark:text-noche-gris">Pozo por ronda</Text>
          <Text className="text-[22px] font-extra text-marca dark:text-noche-marca">{formatearMonto(r.pozo)}</Text>
        </View>
        {r.morosos > 0 ? <Insignia texto={`${r.morosos} con deuda`} tono="peligro" icono="alert-circle" /> : r.estado === 'en_curso' ? <Insignia texto="Al día" tono="exito" icono="checkmark-circle" /> : null}
      </View>
      <Progreso valor={r.progreso} />
      <View className="flex-row items-center gap-[6px]">
        <Ionicons name="calendar-outline" size={14} color={pal.gris} />
        <Text className="text-[13px] text-gris dark:text-noche-gris shrink" numberOfLines={1}>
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
      <Pulsa onPress={onFavorito} hitSlop={10} accessibilityLabel={favorito ? `Quitar ${nombre} de favoritos` : `Marcar ${nombre} como favorito`} accessibilityState={{ selected: !!favorito }} className="absolute top-[31px] right-[16px]">
        <Ionicons name={favorito ? 'star' : 'star-outline'} size={22} color={favorito ? colores.dorado : pal.gris} />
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
    <View className="gap-[8px]">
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
  const pal = usePaleta();
  const color = tono === 'peligro' ? (pal.oscuro ? '#F87171' : colores.peligro) : tono === 'exito' ? (pal.oscuro ? '#4ADE80' : colores.exito) : pal.marca;
  return (
    <View className="flex-1 flex-row items-center gap-[8px] bg-fondo-claro dark:bg-noche-fondo rounded-pildora py-[10px] px-[14px]" accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Ionicons name={icono} size={20} color={color} />
      <View className="shrink">
        <Text className="text-[12px] text-gris dark:text-noche-gris" numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text className="text-[14.5px] font-extra text-tinta dark:text-noche-tinta" style={tono ? { color } : null} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
      </View>
    </View>
  );
}
