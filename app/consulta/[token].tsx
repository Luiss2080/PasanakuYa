import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { useSesion } from '../../src/auth';
import { Aviso, Cargando, EncabezadoApp, Pantalla } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { VistaMiembro } from '../../src/components/VistaMiembro';
import { consultaPorToken } from '../../src/db/consultas';
import { imagenes } from '../../src/ui/imagenes';

/**
 * Página de consulta del miembro por enlace (HU-05): sin sesión y en solo lectura. RP-05: no muestra
 * teléfonos ajenos. Funciona con los datos de este teléfono; la publicación en un servidor queda pendiente.
 */
export default function Consulta() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { datos, error, recargar } = useCarga(() => consultaPorToken(db, String(token ?? '')));

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo={datos ? datos.vista.yo.nombre : 'Consulta del pasanaku'}
          subtitulo="Vista de solo lectura"
          onAtras={() => (router.canGoBack() ? router.back() : router.replace(usuario ? '/' : '/login'))}
        />
      }
    >
      {error ? (
        <Aviso titulo="Sin conexión con los datos" mensaje="Intentá de nuevo." accion="Reintentar" onAccion={recargar} />
      ) : datos === undefined ? (
        <Cargando />
      ) : datos === null ? (
        <Aviso titulo="Enlace no válido" mensaje="El enlace se cambió o ya no existe. Pedile uno nuevo al organizador." imagen={imagenes.vacios.enlace} accion={usuario ? 'Ir al inicio' : 'Iniciar sesión'} onAccion={() => router.replace(usuario ? '/' : '/login')} />
      ) : (
        <VistaMiembro m={datos} />
      )}
    </Pantalla>
  );
}
