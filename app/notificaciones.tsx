import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import {
  Aparece,
  Aviso,
  BotonRedondo,
  Cargando,
  Chips,
  DeslizarFila,
  EncabezadoApp,
  Hoja,
  Pantalla,
  Pulsa,
  Rejilla,
  useDialogos,
} from '../src/components/ui';
import { useAvisos } from '../src/components/useAvisos';
import { volver } from '../src/components/useCarga';
import { archivarAviso, marcarAviso, marcarTodosLeidos, type FilaAviso } from '../src/db/extras';
import { TIPOS_AVISO, type TipoAviso } from '../src/lib/avisos';
import { cuando } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { agruparPorFecha } from '../src/lib/historial';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios, sombra } from '../src/ui/tokens';

type Filtro = 'todos' | 'sin_leer' | TipoAviso;

const TONOS = {
  peligro: ['#FEE2E2', colores.peligro],
  aviso: ['#FEF3C7', colores.aviso],
  exito: ['#DCFCE7', colores.exito],
  marca: [colores.crema, colores.secundario],
} as const;

/** Avisos de la cuenta: leídos y sin leer, marcar todos, deslizar para archivar con «Deshacer». */
export default function Notificaciones() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { toast, opciones } = useDialogos();
  const { datos, error, recargar, refrescar, refrescando, sinLeer } = useAvisos();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const hoy = hoyISO();
  const uid = usuario?.id ?? 0;

  const lista = (datos ?? []).filter((a) =>
    filtro === 'todos' ? true : filtro === 'sin_leer' ? !a.leido_en : a.tipo === filtro,
  );
  const grupos = agruparPorFecha(
    lista.map((a) => ({ ...a, fecha: a.creado_en.slice(0, 10) })),
    hoy,
  );
  const tipos = [...new Set((datos ?? []).map((a) => a.tipo as TipoAviso))].filter(
    (t) => t in TIPOS_AVISO,
  );

  async function abrir(a: FilaAviso) {
    if (!a.leido_en) await marcarAviso(db, uid, a.id, true);
    if (a.ruta) router.push(a.ruta as Href);
    else void recargar();
  }

  async function alternarLeido(a: FilaAviso) {
    await marcarAviso(db, uid, a.id, !a.leido_en);
    void recargar();
  }

  async function archivar(a: FilaAviso) {
    await archivarAviso(db, uid, a.id, true);
    void recargar();
    toast({
      texto: 'Aviso archivado',
      icono: 'archive',
      accion: 'Deshacer',
      onAccion: () => {
        void archivarAviso(db, uid, a.id, false).then(recargar);
      },
    });
  }

  async function leerTodos() {
    const n = await marcarTodosLeidos(db, uid);
    void recargar();
    toast({
      texto: n
        ? `${n} ${n === 1 ? 'aviso marcado' : 'avisos marcados'} como leídos`
        : 'No había avisos sin leer',
      icono: 'checkmark-done',
    });
  }

  const menu = (a: FilaAviso) =>
    opciones(a.titulo, [
      ...(a.ruta
        ? [{ icono: 'open-outline' as const, texto: 'Abrir', onPress: () => void abrir(a) }]
        : []),
      {
        icono: a.leido_en ? ('mail-unread' as const) : ('mail-open' as const),
        texto: a.leido_en ? 'Marcar como no leído' : 'Marcar como leído',
        onPress: () => void alternarLeido(a),
      },
      {
        icono: 'archive' as const,
        texto: 'Archivar',
        detalle: 'Se puede deshacer',
        onPress: () => void archivar(a),
      },
    ]);

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo="Avisos"
          subtitulo={datos ? (sinLeer ? `${sinLeer} sin leer` : 'Todo leído') : 'Cargando…'}
          onAtras={volver(router)}
          acciones={
            <BotonRedondo
              icono="checkmark-done"
              etiqueta="Marcar todos como leídos"
              onPress={leerTodos}
            />
          }
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={refrescar}
          tintColor={colores.secundario}
        />
      }
    >
      {datos && datos.length ? (
        <Aparece>
          <Hoja>
            <Chips<Filtro>
              etiqueta="Filtrar avisos"
              valor={filtro}
              onCambiar={setFiltro}
              opciones={[
                { valor: 'todos', texto: 'Todos', contador: datos.length },
                { valor: 'sin_leer', texto: 'Sin leer', contador: sinLeer },
                ...tipos.map((t) => ({
                  valor: t,
                  texto: TIPOS_AVISO[t].texto,
                  icono: TIPOS_AVISO[t].icono as keyof typeof Ionicons.glyphMap,
                })),
              ]}
            />
          </Hoja>
        </Aparece>
      ) : null}

      {error ? (
        <Aviso
          titulo="No se pudo cargar"
          mensaje="Intenta de nuevo."
          icono="alert-circle-outline"
          accion="Reintentar"
          onAccion={recargar}
        />
      ) : !datos ? (
        <Cargando filas={4} />
      ) : lista.length === 0 ? (
        <Aviso
          titulo={datos.length ? 'Nada con ese filtro' : 'Sin avisos por ahora'}
          mensaje={
            datos.length
              ? 'Prueba con «Todos».'
              : 'Cuando haya un aporte por vencer, un atraso o se acerque un turno, te avisamos acá.'
          }
          imagen={imagenes.vacios.notificaciones}
          accion={datos.length ? 'Ver todos' : undefined}
          onAccion={() => setFiltro('todos')}
        />
      ) : (
        grupos.map((g, gi) => (
          <View key={g.titulo} style={{ gap: espacios.s }}>
            <Text style={estilos.grupo}>{g.titulo}</Text>
            <Rejilla gap={espacios.s}>
              {g.items.map((a, i) => {
                const t = TIPOS_AVISO[a.tipo as TipoAviso] ?? TIPOS_AVISO.reglas;
                const [fondo, color] = TONOS[t.tono];
                return (
                  <Aparece key={a.id} indice={gi * 2 + i}>
                    <DeslizarFila
                      acciones={[
                        {
                          texto: a.leido_en ? 'No leído' : 'Leído',
                          icono: a.leido_en ? 'mail-unread' : 'mail-open',
                          color: colores.secundario,
                          onPress: () => void alternarLeido(a),
                        },
                        {
                          texto: 'Archivar',
                          icono: 'archive',
                          color: colores.oscuro,
                          onPress: () => void archivar(a),
                        },
                      ]}
                    >
                      <Pulsa
                        onPress={() => void abrir(a)}
                        onLongPress={() => menu(a)}
                        accessibilityLabel={`${a.leido_en ? '' : 'Sin leer. '}${a.titulo}. ${a.mensaje}`}
                        accessibilityHint="Mantén presionado para más opciones"
                        style={[estilos.fila, !a.leido_en && estilos.sinLeer]}
                      >
                        <View style={[estilos.icono, { backgroundColor: fondo }]}>
                          <Ionicons
                            name={t.icono as keyof typeof Ionicons.glyphMap}
                            size={22}
                            color={color}
                          />
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={[estilos.titulo, a.leido_en && { fontFamily: fuentes.negrita }]}
                            numberOfLines={2}
                          >
                            {a.titulo}
                          </Text>
                          <Text style={estilos.mensaje} numberOfLines={3}>
                            {a.mensaje}
                          </Text>
                          <Text style={estilos.hora}>{cuando(a.creado_en.slice(0, 10), hoy)}</Text>
                        </View>
                        {!a.leido_en ? (
                          <View style={estilos.punto} accessibilityElementsHidden />
                        ) : null}
                      </Pulsa>
                      {/* Fuera de la fila: un botón no puede contener otro. */}
                      <Pulsa
                        onPress={() => menu(a)}
                        accessibilityLabel={`Opciones de ${a.titulo}`}
                        hitSlop={10}
                        style={estilos.mas}
                      >
                        <Ionicons name="ellipsis-vertical" size={18} color={neutros.gris} />
                      </Pulsa>
                    </DeslizarFila>
                  </Aparece>
                );
              })}
            </Rejilla>
          </View>
        ))
      )}
      {datos && datos.length ? (
        <Text style={estilos.ayuda}>Desliza un aviso a la izquierda para archivarlo.</Text>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    fontSize: 13,
    fontFamily: fuentes.extra,
    color: neutros.gris,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: espacios.xs,
    marginLeft: espacios.xs,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacios.m,
    paddingRight: 36,
    backgroundColor: neutros.blanco,
    borderRadius: radios.tarjeta,
    padding: espacios.l,
    ...sombra,
  },
  sinLeer: { borderWidth: 1.5, borderColor: colores.claro },
  icono: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  mensaje: { fontSize: 13.5, color: neutros.gris, lineHeight: 19 },
  hora: { fontSize: 12, color: colores.secundario, fontFamily: fuentes.negrita, marginTop: 2 },
  punto: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colores.primario,
    marginTop: 6,
  },
  mas: { position: 'absolute', bottom: 12, right: 10, padding: 4 },
  ayuda: { textAlign: 'center', fontSize: 12.5, color: neutros.gris },
});
