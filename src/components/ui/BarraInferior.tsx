import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../../auth';
import { colores } from '../../theme';
import { degradados, fuentes } from '../../ui/tokens';
import { Text } from '../Texto';
import { FondoDegradado } from './FondoDegradado';
import { Pulsa } from './Pulsa';

type Icono = keyof typeof Ionicons.glyphMap;
type Item = { clave: string; titulo: string; icono: Icono; iconoActivo: Icono; ruta: Href };

const INICIO: Item = { clave: 'inicio', titulo: 'Inicio', icono: 'home-outline', iconoActivo: 'home', ruta: '/' };
const PASANAKUS: Item = { clave: 'pasanakus', titulo: 'Pasanakus', icono: 'albums-outline', iconoActivo: 'albums', ruta: '/pasanakus' };
const PERSONAS: Item = { clave: 'personas', titulo: 'Personas', icono: 'people-outline', iconoActivo: 'people', ruta: '/personas' };
const AJUSTES: Item = { clave: 'ajustes', titulo: 'Ajustes', icono: 'settings-outline', iconoActivo: 'settings', ruta: '/ajustes' };

/** Botón central elevado de cada rol (como «Pagar» en CrucePass). */
const CENTRO = {
  organizador: { clave: 'cobros', titulo: 'Cobrar', icono: 'cash' as Icono, ruta: '/cobros' as Href },
  participante: { clave: 'mis-pagos', titulo: 'Mis pagos', icono: 'receipt' as Icono, ruta: '/mis-pagos' as Href },
};

/** Alto de la barra y cuánto sobresale el botón central. */
const ALTO_BARRA = 66;
const SOBRESALE = 26;
export const ALTO_TOTAL_BARRA = ALTO_BARRA + SOBRESALE;

/** Barra inferior oscura con botón central elevado: Cobrar (organizador) o Mis pagos (participante). */
export function BarraInferior({ activa }: { activa: string }) {
  const { usuario } = useSesion();
  const organizador = usuario?.rol !== 'participante';
  const izquierda = organizador ? [INICIO, PASANAKUS] : [INICIO];
  const derecha = organizador ? [PERSONAS, AJUSTES] : [AJUSTES];
  const centro = organizador ? CENTRO.organizador : CENTRO.participante;

  const item = (i: Item) => {
    const esActiva = i.clave === activa;
    return (
      <Pressable
        key={i.clave}
        accessibilityRole="tab"
        accessibilityLabel={i.titulo}
        accessibilityState={{ selected: esActiva }}
        onPress={() => {
          if (!esActiva) router.navigate(i.ruta);
        }}
        style={estilos.item}
      >
        <Ionicons name={esActiva ? i.iconoActivo : i.icono} size={24} color={esActiva ? colores.claro : '#A5B4CF'} />
        <Text style={[estilos.titulo, esActiva && estilos.tituloActivo]} numberOfLines={1}>
          {i.titulo}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={estilos.contenedor} accessibilityRole="tablist">
      <View style={estilos.fondo}>
        <FondoDegradado colores={degradados.oscuro} radio={28} direccion="vertical" />
      </View>
      <View style={estilos.fila}>
        {izquierda.map(item)}
        <Pulsa
          accessibilityLabel={centro.titulo}
          accessibilityState={{ selected: activa === centro.clave }}
          onPress={() => activa !== centro.clave && router.navigate(centro.ruta)}
          style={estilos.centro}
        >
          <View style={estilos.boton}>
            <FondoDegradado colores={degradados.icono} radio={31} />
            <Ionicons name={centro.icono} size={28} color={colores.blanco} />
          </View>
          <Text style={[estilos.titulo, estilos.tituloActivo]}>{centro.titulo}</Text>
        </Pulsa>
        {derecha.map(item)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { marginHorizontal: 12, height: ALTO_TOTAL_BARRA },
  fondo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: ALTO_BARRA,
    borderRadius: 28,
    backgroundColor: colores.oscuro,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fila: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 6 },
  item: { flex: 1, height: ALTO_BARRA, alignItems: 'center', justifyContent: 'center', gap: 3 },
  centro: { flex: 1.15, height: ALTO_TOTAL_BARRA, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9, gap: 3 },
  boton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#F1F4F7',
    backgroundColor: colores.primario,
    shadowColor: colores.secundario,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  titulo: { fontSize: 12, fontFamily: fuentes.media, color: '#A5B4CF' },
  tituloActivo: { color: colores.claro, fontFamily: fuentes.extra },
});
