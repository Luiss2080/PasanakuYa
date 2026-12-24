import '../global.css';
import '../src/ui/nativewind';

import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { SesionProvider, useSesion } from '../src/auth';
import { DialogosProvider } from '../src/components/ui';
import { DB_NAME } from '../src/db';
import { prepararBase } from '../src/db/preparar';
import { PreferenciasProvider } from '../src/preferencias';
import { colores } from '../src/theme';
import { usePaleta } from '../src/components/vista';

function Cargando() {
  const pal = usePaleta();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: pal.fondo }}>
      <ActivityIndicator size="large" color={colores.secundario} />
    </View>
  );
}

/**
 * Navegación con rutas protegidas: sin sesión solo se ve el acceso (y la consulta por enlace, que es de
 * solo lectura); el organizador administra sus pasanakus y el participante ve los suyos.
 */
function Raiz() {
  const { cargando, usuario } = useSesion();
  const pal = usePaleta();
  if (cargando) return <Cargando />;
  const organizador = usuario?.rol === 'organizador';
  const participante = usuario?.rol === 'participante';

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: pal.fondo } }}>
      <Stack.Screen name="consulta/[token]" />
      <Stack.Screen name="bienvenida" options={{ animation: 'fade' }} />
      <Stack.Protected guard={!!usuario}>
        {/* Las pestañas de la barra inferior cambian con fundido, como en CrucePass. */}
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="ajustes" options={{ animation: 'fade' }} />
        <Stack.Screen name="comprobante/[id]" />
        <Stack.Screen name="notificaciones" />
        <Stack.Screen name="estadisticas" />
        <Stack.Screen name="historial" />
        <Stack.Screen name="ayuda" />
        <Stack.Screen name="reclamos" />
        <Stack.Screen name="preferencias" />
        <Stack.Screen name="legal" />
        <Stack.Protected guard={organizador}>
          <Stack.Screen name="pasanakus" options={{ animation: 'fade' }} />
          <Stack.Screen name="pasanaku-form" />
          <Stack.Screen name="pasanaku/[id]" />
          <Stack.Screen name="participantes/[grupoId]" />
          <Stack.Screen name="participante/[id]" />
          <Stack.Screen name="calendario/[grupoId]" />
          <Stack.Screen name="ronda/[id]" />
          <Stack.Screen name="reglas/[grupoId]" />
          <Stack.Screen name="cobros" options={{ animation: 'fade' }} />
          <Stack.Screen name="personas" options={{ animation: 'fade' }} />
          <Stack.Screen name="respaldo" />
        </Stack.Protected>
        <Stack.Protected guard={participante}>
          <Stack.Screen name="mi/[id]" />
          <Stack.Screen name="mis-pagos" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack.Protected>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  // Si las fuentes fallan, se sigue con la del sistema en vez de bloquear la app.
  if (!fuentesListas && !errorFuentes) return null;

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={prepararBase}>
      <SesionProvider>
        <PreferenciasProvider>
          <DialogosProvider>
            <StatusBar style="light" />
            <Raiz />
          </DialogosProvider>
        </PreferenciasProvider>
      </SesionProvider>
    </SQLiteProvider>
  );
}
