import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '../Texto';
import { ESTADOS_RECLAMO, type EstadoReclamo } from '../../lib/ayuda';
import { colores } from '../../theme';
import { usePaleta } from '../vista';

export const PASOS: EstadoReclamo[] = ['abierto', 'en_revision', 'resuelto'];

/** Línea de seguimiento: Enviado → En revisión → Resuelto. */
export function Seguimiento({ estado }: { estado: EstadoReclamo }) {
  const pal = usePaleta();
  const paso = ESTADOS_RECLAMO[estado].paso;
  return (
    <View
      className="flex-row items-start"
      accessible
      accessibilityLabel={`Estado: ${ESTADOS_RECLAMO[estado].texto}`}
    >
      {PASOS.map((e, i) => {
        const hecho = ESTADOS_RECLAMO[e].paso <= paso;
        return (
          <View key={e} className="flex-1 items-center gap-[4px]">
            {/* Cada paso dibuja su mitad de línea a cada lado, detrás de su propio círculo. */}
            {i > 0 ? (
              <View className={`absolute top-[11.5px] w-[50%] h-[3px] left-0 ${hecho ? 'bg-marca' : 'bg-linea dark:bg-noche-linea'}`} />
            ) : null}
            {i < PASOS.length - 1 ? (
              <View
                className={`absolute top-[11.5px] w-[50%] h-[3px] left-[50%] ${ESTADOS_RECLAMO[PASOS[i + 1]].paso <= paso ? 'bg-marca' : 'bg-linea dark:bg-noche-linea'}`}
              />
            ) : null}
            <View className={`w-[26px] h-[26px] rounded-[13px] border-[2px] items-center justify-center ${hecho ? 'bg-marca border-marca' : 'bg-fondo-claro dark:bg-noche-fondo border-linea dark:border-noche-linea'}`}>
              <Ionicons
                name={
                  hecho ? 'checkmark' : (ESTADOS_RECLAMO[e].icono as keyof typeof Ionicons.glyphMap)
                }
                size={14}
                color={hecho ? colores.blanco : pal.gris}
              />
            </View>
            <Text className="text-[12px] font-negrita text-gris dark:text-noche-gris" style={hecho && { color: pal.marca }}>
              {ESTADOS_RECLAMO[e].texto}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
