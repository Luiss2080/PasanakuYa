import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, Share, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Buscador, Cargando, Chips, Contador, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Separador, useDialogos } from '../src/components/ui';
import { useCarga, volver } from '../src/components/useCarga';
import { movimientosOrganizador, movimientosParticipante } from '../src/db/extras';
import { fechaMedia } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { agruparPorFecha, filtrarMovimientos, totales, type FiltroMovimiento, type Movimiento, type Orden } from '../src/lib/historial';
import { usePreferencias } from '../src/preferencias';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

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
  const organizador = usuario?.rol === 'organizador';
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => (organizador ? movimientosOrganizador(db, usuario!.id) : movimientosParticipante(db, usuario!.id)));
  const [tipo, setTipo] = useState<FiltroMovimiento>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<Orden>('reciente');
  const [grupoId, setGrupoId] = useState<number | null>(null);
  const hoy = hoyISO();

  const lista = filtrarMovimientos(datos ?? [], { tipo, busqueda, grupoId, orden });
  const t = totales(lista);
  const pasanakus = [...new Map((datos ?? []).map((m) => [m.grupoId, m.grupo])).entries()];
  const grupoNombre = pasanakus.find(([id]) => id === grupoId)?.[1];
  const secciones = prefs.agruparHistorial && orden !== 'monto' ? agruparPorFecha(lista, hoy) : [{ titulo: '', items: lista }];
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
        <Hoja style={{ gap: espacios.m }}>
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
            <Pulsa onPress={() => setGrupoId(null)} accessibilityLabel={`Quitar filtro ${grupoNombre}`} style={estilos.filtroActivo}>
              <Ionicons name="albums" size={15} color={colores.secundario} />
              <Text style={estilos.filtroTexto}>{grupoNombre}</Text>
              <Ionicons name="close-circle" size={17} color={colores.secundario} />
            </Pulsa>
          ) : null}
        </Hoja>
      </Aparece>

      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intentá de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando filas={5} />
      ) : !datos.length ? (
        <Aviso titulo="Todavía no hay movimientos" mensaje="Los aportes y entregas del pozo van a aparecer acá." imagen={imagenes.vacios.aportes} />
      ) : !lista.length ? (
        <Aviso titulo="Sin resultados" mensaje="No hay movimientos con ese filtro." imagen={imagenes.vacios.busqueda} accion="Quitar filtros" onAccion={() => { setTipo('todos'); setBusqueda(''); setGrupoId(null); }} />
      ) : (
        <>
          <Aparece indice={1} style={estilos.totales}>
            <View style={estilos.total}>
              <Text style={estilos.totalEtiqueta}>{organizador ? 'Cobrado' : 'Aportado'}</Text>
              <Contador valor={t.aportes} style={estilos.totalValor} numberOfLines={1} adjustsFontSizeToFit />
            </View>
            <View style={estilos.total}>
              <Text style={estilos.totalEtiqueta}>{organizador ? 'Pozos entregados' : 'Pozos recibidos'}</Text>
              <Contador valor={t.entregas} style={[estilos.totalValor, { color: colores.exito }]} numberOfLines={1} adjustsFontSizeToFit />
            </View>
          </Aparece>
          {secciones.map((s, si) => (
            <Aparece key={s.titulo || 'todo'} indice={si + 2} style={{ gap: espacios.s }}>
              {s.titulo ? <Text style={estilos.seccion}>{s.titulo}</Text> : null}
              <Hoja relleno={espacios.m}>
                {s.items.map((m, i) => (
                  <View key={m.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => abrir(m)} onLongPress={() => menuFila(m)} accessibilityLabel={`${m.titulo}, ${m.grupo}, ${formatearMonto(m.monto)}, ${fechaMedia(m.fecha)}`} accessibilityHint="Mantené presionado para más opciones" style={estilos.fila}>
                      <View style={[estilos.icono, m.tipo === 'entrega' && { backgroundColor: '#DCFCE7' }]}>
                        <Ionicons name={m.tipo === 'entrega' ? 'gift' : 'arrow-down-circle'} size={22} color={m.tipo === 'entrega' ? colores.exito : colores.secundario} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {m.titulo}
                        </Text>
                        <Text style={estilos.detalle} numberOfLines={1}>
                          {m.grupo} · {m.detalle}
                        </Text>
                        <Text style={estilos.detalle}>{fechaMedia(m.fecha)}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text style={[estilos.monto, m.tipo === 'entrega' && { color: colores.exito }]}>{formatearMonto(m.monto)}</Text>
                        {m.aTiempo != null ? <Insignia texto={m.aTiempo ? 'A tiempo' : 'Con atraso'} tono={m.aTiempo ? 'exito' : 'aviso'} /> : <Insignia texto="Pozo" tono="exito" icono="gift" />}
                      </View>
                    </Pulsa>
                  </View>
                ))}
              </Hoja>
            </Aparece>
          ))}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  filtroActivo: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colores.crema, borderRadius: radios.pildora, paddingHorizontal: 12, paddingVertical: 6 },
  filtroTexto: { fontSize: 13.5, fontFamily: fuentes.extra, color: colores.secundario },
  totales: { flexDirection: 'row', gap: espacios.m },
  total: { flex: 1, backgroundColor: neutros.blanco, borderRadius: radios.tarjeta, padding: espacios.l, gap: 2 },
  totalEtiqueta: { fontSize: 12.5, color: neutros.gris, fontFamily: fuentes.negrita },
  totalValor: { fontSize: 20, fontFamily: fuentes.extra, color: colores.secundario },
  seccion: { fontSize: 13, fontFamily: fuentes.extra, color: neutros.gris, textTransform: 'uppercase', letterSpacing: 0.6, marginLeft: espacios.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, minHeight: 64 },
  icono: { width: 44, height: 44, borderRadius: 14, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  monto: { fontSize: 14.5, fontFamily: fuentes.extra, color: colores.secundario },
});
