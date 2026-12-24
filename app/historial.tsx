import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, Share, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Buscador, Cargando, Chips, Contador, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Separador, useDialogos } from '../src/components/ui';
import { useCarga, volver } from '../src/components/useCarga';
import { useTramos, VerMas } from '../src/components/useTramos';
import { movimientosOrganizador, movimientosParticipante } from '../src/db/extras';
import { fechaMedia } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { agruparPorFecha, filtrarMovimientos, totales, type FiltroMovimiento, type Movimiento, type Orden } from '../src/lib/historial';
import { usePreferencias } from '../src/preferencias';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';
import { usePaleta } from '../src/components/vista';

const ORDENES: { valor: Orden; texto: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  { valor: 'reciente', texto: 'Más recientes primero', icono: 'arrow-down' },
  { valor: 'antiguo', texto: 'Más antiguos primero', icono: 'arrow-up' },
  { valor: 'monto', texto: 'Monto más alto primero', icono: 'cash' },
];

/** Historial de aportes y pozos entregados, con filtros, búsqueda, orden y agrupado por fecha. */
export default function Historial() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { prefs, cambiar } = usePreferencias();
  const { opciones } = useDialogos();
  const pal = usePaleta();
  const organizador = usuario?.rol === 'organizador';
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => (organizador ? movimientosOrganizador(db, usuario!.id) : movimientosParticipante(db, usuario!.id)));
  const [tipo, setTipo] = useState<FiltroMovimiento>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<Orden>('reciente');
  const [grupoId, setGrupoId] = useState<number | null>(null);
  const hoy = hoyISO();

  const lista = filtrarMovimientos(datos ?? [], { tipo, busqueda, grupoId, orden });
  const t = totales(lista);
  // Los totales son de toda la lista; en pantalla se pintan por tramos.
  const { visibles: filas, quedan, verMas } = useTramos(lista, `${tipo}|${busqueda}|${grupoId}|${orden}`);
  const pasanakus = [...new Map((datos ?? []).map((m) => [m.grupoId, m.grupo])).entries()];
  const grupoNombre = pasanakus.find(([id]) => id === grupoId)?.[1];
  const secciones = prefs.agruparHistorial && orden !== 'monto' ? agruparPorFecha(filas, hoy) : [{ titulo: '', items: filas }];
  const contar = (f: FiltroMovimiento) => filtrarMovimientos(datos ?? [], { tipo: f, busqueda: '', grupoId }).length;

  function abrir(m: Movimiento) {
    if (m.aporteId) router.push(`/comprobante/${m.aporteId}`);
    else if (organizador) router.push(`/ronda/${m.rondaId}`);
  }

  function compartirLista() {
    const lineas = lista.slice(0, 60).map((m) => `${fechaMedia(m.fecha)} · ${m.titulo} · ${m.grupo} · ${formatearMonto(m.monto)}`);
    void Share.share({ message: `Historial PasanakuYa${grupoNombre ? ` · ${grupoNombre}` : ''}\n\n${lineas.join('\n')}\n\nAportes: ${formatearMonto(t.aportes)} · Pozos: ${formatearMonto(t.entregas)}` });
  }

  function menuOpciones() {
    opciones('Opciones del historial', [
      ...ORDENES.map((o) => ({ icono: o.icono, texto: o.texto, elegida: orden === o.valor, onPress: () => setOrden(o.valor) })),
      { icono: 'albums', texto: grupoNombre ? `Pasanaku: ${grupoNombre}` : 'Filtrar por pasanaku', detalle: 'Ver solo uno', onPress: () => setTimeout(menuPasanakus, 350) },
      { icono: prefs.agruparHistorial ? 'list' : 'calendar', texto: prefs.agruparHistorial ? 'No agrupar por fecha' : 'Agrupar por fecha', onPress: () => void cambiar({ agruparHistorial: !prefs.agruparHistorial }) },
      { icono: 'share-social', texto: 'Compartir lo que se ve', detalle: `${lista.length} movimientos`, onPress: compartirLista },
    ]);
  }

  function menuPasanakus() {
    opciones('Filtrar por pasanaku', [{ icono: 'apps', texto: 'Todos', elegida: grupoId == null, onPress: () => setGrupoId(null) }, ...pasanakus.map(([id, nombre]) => ({ icono: 'albums-outline' as const, texto: nombre, elegida: grupoId === id, onPress: () => setGrupoId(id) }))]);
  }

  function menuFila(m: Movimiento) {
    opciones(m.titulo, [
      ...(m.aporteId ? [{ icono: 'receipt' as const, texto: 'Ver comprobante', onPress: () => router.push(`/comprobante/${m.aporteId}`) }] : []),
      ...(organizador ? [{ icono: 'layers' as const, texto: 'Ver la ronda', onPress: () => router.push(`/ronda/${m.rondaId}`) }] : []),
      { icono: 'albums' as const, texto: `Solo ${m.grupo}`, onPress: () => setGrupoId(m.grupoId) },
      { icono: 'share-social' as const, texto: 'Compartir', onPress: () => void Share.share({ message: `${m.titulo} · ${m.grupo} · ${m.detalle} · ${fechaMedia(m.fecha)} · ${formatearMonto(m.monto)}` }) },
    ]);
  }

  return (
    <Pantalla
      alFinal={verMas}
      encabezado={
        <EncabezadoApp
          titulo="Historial"
          subtitulo={organizador ? 'Aportes cobrados y pozos entregados' : 'Tus aportes y pozos recibidos'}
          onAtras={volver(router)}
          acciones={<BotonRedondo icono="options" etiqueta="Ordenar y filtrar" onPress={menuOpciones} />}
        />
      }
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      <Aparece>
        <Hoja className="gap-[12px]">
          <Buscador valor={busqueda} onCambiar={setBusqueda} placeholder={organizador ? 'Buscar persona o pasanaku' : 'Buscar pasanaku o comprobante'} />
          <Chips<FiltroMovimiento>
            etiqueta="Filtrar por tipo"
            valor={tipo}
            onCambiar={setTipo}
            opciones={[
              { valor: 'todos', texto: 'Todo', contador: datos ? contar('todos') : undefined },
              { valor: 'aporte', texto: 'Aportes', icono: 'cash-outline' },
              { valor: 'entrega', texto: 'Pozos', icono: 'gift-outline' },
              { valor: 'atrasados', texto: 'Con atraso', icono: 'time-outline', contador: datos ? contar('atrasados') : undefined },
            ]}
          />
          {grupoNombre ? (
            <Pulsa onPress={() => setGrupoId(null)} accessibilityLabel={`Quitar filtro ${grupoNombre}`} className="flex-row items-center gap-[6px] self-start bg-crema dark:bg-noche-suave rounded-pildora px-[12px] py-[6px]">
              <Ionicons name="albums" size={15} color={pal.marca} />
              <Text className="text-[13.5px] font-extra text-marca dark:text-noche-marca">{grupoNombre}</Text>
              <Ionicons name="close-circle" size={17} color={pal.marca} />
            </Pulsa>
          ) : null}
        </Hoja>
      </Aparece>

      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intenta de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando filas={5} />
      ) : !datos.length ? (
        <Aviso titulo="Todavía no hay movimientos" mensaje="Los aportes y entregas del pozo van a aparecer acá." imagen={imagenes.vacios.aportes} />
      ) : !lista.length ? (
        <Aviso titulo="Sin resultados" mensaje="No hay movimientos con ese filtro." imagen={imagenes.vacios.busqueda} accion="Quitar filtros" onAccion={() => { setTipo('todos'); setBusqueda(''); setGrupoId(null); }} />
      ) : (
        <>
          <Aparece indice={1} className="flex-row gap-[12px]">
            <View className="flex-1 bg-white dark:bg-noche-superficie rounded-tarjeta p-[16px] gap-[2px]">
              <Text className="text-[12.5px] text-gris dark:text-noche-gris font-negrita">{organizador ? 'Cobrado' : 'Aportado'}</Text>
              <Contador valor={t.aportes} className="text-[20px] font-extra text-marca dark:text-noche-marca" numberOfLines={1} adjustsFontSizeToFit />
            </View>
            <View className="flex-1 bg-white dark:bg-noche-superficie rounded-tarjeta p-[16px] gap-[2px]">
              <Text className="text-[12.5px] text-gris dark:text-noche-gris font-negrita">{organizador ? 'Pozos entregados' : 'Pozos recibidos'}</Text>
              <Contador valor={t.entregas} className="text-[20px] font-extra text-exito dark:text-[#4ADE80]" numberOfLines={1} adjustsFontSizeToFit />
            </View>
          </Aparece>
          {secciones.map((s, si) => (
            <Aparece key={s.titulo || 'todo'} indice={si + 2} className="gap-[8px]">
              {s.titulo ? <Text className="text-[13px] font-extra text-gris dark:text-noche-gris uppercase tracking-[0.6px] ml-[4px]">{s.titulo}</Text> : null}
              <Hoja relleno={espacios.m}>
                {s.items.map((m, i) => (
                  <View key={m.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => abrir(m)} onLongPress={() => menuFila(m)} accessibilityLabel={`${m.titulo}, ${m.grupo}, ${formatearMonto(m.monto)}, ${fechaMedia(m.fecha)}`} accessibilityHint="Mantén presionado para más opciones" className="flex-row items-center gap-[12px] py-[8px] min-h-[64px]">
                      <View className={`w-[44px] h-[44px] rounded-icono items-center justify-center ${m.tipo === 'entrega' ? 'bg-[#DCFCE7] dark:bg-[rgba(22,163,74,0.18)]' : 'bg-crema dark:bg-noche-suave'}`}>
                        <Ionicons name={m.tipo === 'entrega' ? 'gift' : 'arrow-down-circle'} size={22} color={m.tipo === 'entrega' ? colores.exito : pal.marca} />
                      </View>
                      <View className="flex-1 gap-[2px]">
                        <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {m.titulo}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                          {m.grupo} · {m.detalle}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris">{fechaMedia(m.fecha)}</Text>
                      </View>
                      <View className="items-end gap-[4px]">
                        <Text className="text-[14.5px] font-extra text-marca dark:text-noche-marca" style={m.tipo === 'entrega' && { color: colores.exito }}>{formatearMonto(m.monto)}</Text>
                        {m.aTiempo != null ? <Insignia texto={m.aTiempo ? 'A tiempo' : 'Con atraso'} tono={m.aTiempo ? 'exito' : 'aviso'} /> : <Insignia texto="Pozo" tono="exito" icono="gift" />}
                      </View>
                    </Pulsa>
                  </View>
                ))}
              </Hoja>
            </Aparece>
          ))}
          <VerMas quedan={quedan} onPress={verMas} />
        </>
      )}
    </Pantalla>
  );
}
