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
import { neutros } from '../src/ui/tokens';

function Cargando() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: neutros.fondoClaro }}>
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
  if (cargando) return <Cargando />;
  const organizador = usuario?.rol === 'organizador';
  const participante = usuario?.rol === 'participante';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: neutros.fondoClaro } }}>
      <Stack.Screen name="consulta/[token]" />
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="index" />
        <Stack.Screen name="ajustes" />
        <Stack.Screen name="comprobante/[id]" />
        <Stack.Protected guard={organizador}>
          <Stack.Screen name="pasanakus" />
          <Stack.Screen name="pasanaku-form" />
          <Stack.Screen name="pasanaku/[id]" />
          <Stack.Screen name="participantes/[grupoId]" />
          <Stack.Screen name="participante/[id]" />
          <Stack.Screen name="calendario/[grupoId]" />
          <Stack.Screen name="ronda/[id]" />
          <Stack.Screen name="reglas/[grupoId]" />
          <Stack.Screen name="cobros" />
          <Stack.Screen name="personas" />
          <Stack.Screen name="respaldo" />
        </Stack.Protected>
        <Stack.Protected guard={participante}>
          <Stack.Screen name="mi/[id]" />
          <Stack.Screen name="mis-pagos" />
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
