import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { leerAvatar } from '../lib/avatar';
import { colores } from '../theme';
import { Text } from './Texto';

/** Avatar de la cuenta: el ícono y color elegidos en Ajustes, o la inicial si no eligió. */
export function AvatarUsuario({ nombre, avatar, tamano = 60, borde = true }: { nombre: string; avatar: string | null | undefined; tamano?: number; borde?: boolean }) {
  const a = leerAvatar(avatar);
  return (
    <View
      className={`items-center justify-center ${borde ? 'border-[2.5px] border-[rgba(255,255,255,0.85)]' : ''}`} style={{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: a?.color ?? 'rgba(30,27,75,0.45)' }}
      accessibilityLabel={`Usuario ${nombre}`}
    >
      {a ? <Ionicons name={a.icono} size={tamano * 0.5} color={colores.blanco} /> : <Text className="text-white font-extra" style={{ fontSize: tamano * 0.43 }}>{nombre.trim().charAt(0).toUpperCase() || '?'}</Text>}
    </View>
  );
}
