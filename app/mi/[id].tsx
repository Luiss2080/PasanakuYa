import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { useSesion } from '../../src/auth';
import { Aviso, Cargando, EncabezadoApp, Pantalla, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { VistaMiembro } from '../../src/components/VistaMiembro';
import { aceptarReglas, miPasanaku } from '../../src/db/consultas';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';

/** Pasanaku visto por el participante con su cuenta (HU-05): solo lectura y aceptación de reglas (HU-01). */
export default function MiPasanaku() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { avisar } = useDialogos();
  const [aceptando, setAceptando] = useState(false);
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => miPasanaku(db, Number(id), usuario!.id));

  async function aceptar() {
    if (!datos?.regla) return;
    setAceptando(true);
    try {
      await aceptarReglas(db, datos.participanteId, datos.regla.id);
      await recargar();
      void avisar({ titulo: 'Reglas aceptadas', mensaje: `Quedó registrada la fecha de hoy para la versión ${datos.regla.version}.`, tipo: 'exito' });
    } catch {
      void avisar({ titulo: 'No se pudo guardar. Intenta de nuevo.', tipo: 'error' });
    } finally {
      setAceptando(false);
    }
  }

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo={datos?.datos.grupo.nombre ?? 'Mi pasanaku'} subtitulo="Solo lectura" onAtras={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : datos === undefined ? (
        <Cargando />
      ) : datos === null ? (
        <Aviso titulo="No estás en este pasanaku" mensaje="Puede que el organizador te haya quitado el acceso." imagen={imagenes.vacios.pasanakus} accion="Volver al inicio" onAccion={() => router.replace('/')} />
      ) : (
        <VistaMiembro m={datos} onAceptar={aceptar} aceptando={aceptando} />
      )}
    </Pantalla>
  );
}
