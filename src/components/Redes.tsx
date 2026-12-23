import { FontAwesome6 } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';

import { colores } from '../theme';
import { espacios, fuentes, neutros } from '../ui/tokens';
import { Text } from './Texto';
import { Pulsa, useDialogos } from './ui';

type Red = { nombre: string; icono: keyof typeof FontAwesome6.glyphMap; color: string; url: string | null };

/** Redes oficiales de la app. Sin URL todavía: al tocar se avisa «Muy pronto». */
export const REDES: Red[] = [
  { nombre: 'WhatsApp', icono: 'whatsapp', color: '#25D366', url: null },
  { nombre: 'Facebook', icono: 'facebook-f', color: '#1877F2', url: null },
  { nombre: 'Instagram', icono: 'instagram', color: '#E4405F', url: null },
  { nombre: 'TikTok', icono: 'tiktok', color: '#111111', url: null },
  { nombre: 'X', icono: 'x-twitter', color: '#111111', url: null },
];

/** Fila «Síguenos en redes» del pie del login (fórmula CrucePass), con los íconos reales de cada red. */
export function Redes() {
  const { avisar } = useDialogos();
  async function abrir(r: Red) {
    if (r.url) await Linking.openURL(r.url);
    else void avisar({ titulo: 'Muy pronto', mensaje: `Estamos preparando nuestra cuenta de ${r.nombre}. ¡Gracias por tu interés!`, icono: 'megaphone-outline' });
  }
  return (
    <View style={estilos.caja}>
      <Text style={estilos.titulo}>Síguenos en redes</Text>
      <View style={estilos.fila}>
        {REDES.map((r) => (
          <Pulsa key={r.nombre} onPress={() => abrir(r)} accessibilityLabel={r.nombre} style={estilos.boton}>
            <FontAwesome6 name={r.icono} size={20} color={r.color} />
          </Pulsa>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { alignItems: 'center', gap: espacios.s, marginTop: espacios.xl },
  titulo: { fontSize: 13, fontFamily: fuentes.extra, color: neutros.gris, letterSpacing: 0.3 },
  fila: { flexDirection: 'row', gap: espacios.m },
  boton: { width: 46, height: 46, borderRadius: 23, backgroundColor: neutros.blanco, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colores.claro, shadowColor: '#1E1B4B', shadowOpacity: 0.07, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
});
