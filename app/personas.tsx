import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Avatar } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, Buscador, Cargando, Chips, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Separador, useDialogos } from '../src/components/ui';
import { useCarga } from '../src/components/useCarga';
import { useTramos, VerMas } from '../src/components/useTramos';
import { listarPersonas, type Persona } from '../src/db/consultas';
import { formatearMonto } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Orden = 'nombre' | 'puntualidad' | 'deuda';
const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Personas de todos los pasanakus con su puntualidad (HU-04), para decidir a quién aceptar otra vez. */
export default function Personas() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { opciones } = useDialogos();
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<Orden>('puntualidad');
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => listarPersonas(db, usuario!.id));

  const visibles = useMemo(
    () =>
      (datos ?? [])
    .filter((p) => !busqueda.trim() || sinTildes(p.nombre).includes(sinTildes(busqueda.trim())))
    .sort((a, b) =>
      orden === 'nombre' ? a.nombre.localeCompare(b.nombre) : orden === 'deuda' ? b.deuda - a.deuda || a.nombre.localeCompare(b.nombre) : (b.puntualidad.porcentaje ?? -1) - (a.puntualidad.porcentaje ?? -1) || a.nombre.localeCompare(b.nombre),
        ),
    [datos, busqueda, orden],
  );
  const { visibles: filas, quedan, verMas } = useTramos(visibles, `${busqueda}|${orden}`);

  function abrir(p: Persona) {
    if (p.grupos.length === 1) {
      router.push(`/participante/${p.grupos[0].participanteId}`);
      return;
    }
    opciones(p.nombre, p.grupos.map((g) => ({ icono: 'albums-outline' as const, texto: g.nombre, detalle: 'Ver ficha en este pasanaku', onPress: () => router.push(`/participante/${g.participanteId}`) })), 'Está en varios pasanakus');
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Personas" subtitulo={datos ? `${datos.length} en tus pasanakus` : 'Cargando…'} />} barra="personas" alFinal={verMas} refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}>
      <Aparece>
        <Hoja className="gap-[12px]">
          <Buscador valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar persona" />
          <Chips<Orden>
            etiqueta="Ordenar"
            valor={orden}
            onCambiar={setOrden}
            opciones={[
              { valor: 'puntualidad', texto: 'Más puntuales', icono: 'ribbon-outline' },
              { valor: 'deuda', texto: 'Con deuda', icono: 'alert-circle-outline' },
              { valor: 'nombre', texto: 'A-Z', icono: 'text-outline' },
            ]}
          />
        </Hoja>
      </Aparece>
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : datos.length === 0 ? (
        <Aviso titulo="Todavía no hay personas" mensaje="Aparecen cuando sumas participantes a tus pasanakus." imagen={imagenes.vacios.participantes} accion="Ir a pasanakus" onAccion={() => router.navigate('/pasanakus')} />
      ) : visibles.length === 0 ? (
        <Aviso titulo="Sin resultados" mensaje="No hay nadie con ese nombre." imagen={imagenes.vacios.busqueda} />
      ) : (
        <Aparece indice={1}>
          <Hoja relleno={espacios.m}>
            {filas.map((p, i) => (
              <View key={p.clave}>
                {i > 0 ? <Separador /> : null}
                <Pulsa onPress={() => abrir(p)} accessibilityLabel={`${p.nombre}, ${p.puntualidad.calificacion}`} className="flex-row items-center gap-[12px] py-[8px] min-h-[58px]">
                  <Avatar nombre={p.nombre} tamano={42} />
                  <View className="flex-1">
                    <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                      {p.nombre}
                    </Text>
                    <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                      {p.grupos.length} {p.grupos.length === 1 ? 'pasanaku' : 'pasanakus'} · {p.puntualidad.porcentaje == null ? 'sin historial' : `${p.puntualidad.porcentaje} % a tiempo`}
                      {p.deuda > 0 ? ` · debe ${formatearMonto(p.deuda)}` : ''}
                    </Text>
                  </View>
                  <Insignia texto={p.puntualidad.calificacion} tono={p.puntualidad.tono} />
                </Pulsa>
              </View>
            ))}
          </Hoja>
          <VerMas quedan={quedan} onPress={verMas} />
        </Aparece>
      )}
    </Pantalla>
  );
}
