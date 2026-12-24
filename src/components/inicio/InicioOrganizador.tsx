import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';

import { Avatar, DatoChip, Progreso, TarjetaPasanaku } from '../pasanaku';
import { Text } from '../Texto';
import { AccesoRapido, Aparece, Aviso, BotonDegradado, Cargando, Chips, Contador, Hoja, Pantalla, Pulsa, Rejilla, Separador, TituloSeccion, useDialogos } from '../ui';
import { useCarga } from '../useCarga';
import { listarCobros, listarGrupos, resumenDe } from '../../db/consultas';
import { alternarFavorito, listarFavoritos } from '../../db/extras';
import { cuando, fechaMedia } from '../../lib/fechas';
import { formatearMonto, hoyISO } from '../../lib/format';
import { redondear } from '../../lib/pasanaku';
import { colores } from '../../theme';
import { imagenes } from '../../ui/imagenes';
import { espacios } from '../../ui/tokens';
import { Pasos } from './Pasos';

export type PropsInicio = { usuarioId: number; encabezado: () => ReactNode };

/** Inicio del organizador: lo que falta cobrar, accesos, próximas entregas y sus pasanakus. */
export function InicioOrganizador({ usuarioId, encabezado }: PropsInicio) {
  const db = useSQLiteContext();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => {
    const grupos = await listarGrupos(db, usuarioId);
    const cobros = await listarCobros(db, usuarioId);
    return {
      grupos: grupos.map((g) => ({ ...g, resumen: resumenDe(g) })),
      cobros,
      favoritos: await listarFavoritos(db, usuarioId),
    };
  });
  const { toast } = useDialogos();
  const [vista, setVista] = useState<'favoritos' | 'recientes'>('favoritos');

  const hoy = hoyISO();
  const enCurso = datos?.grupos.filter((g) => g.resumen.estado === 'en_curso') ?? [];
  const porCobrar = redondear(enCurso.reduce((s, g) => s + g.resumen.faltaActual, 0));
  const atrasado = redondear(enCurso.reduce((s, g) => s + g.resumen.deudaVencida, 0));
  const pendientes = datos ? datos.cobros.vencidos.length + datos.cobros.ronda.length : undefined;

  return (
    <Pantalla
      encabezado={encabezado()}
      solape={36}
      barra="inicio"
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={refrescar}
          tintColor={colores.secundario}
        />
      }
    >
      {error ? (
        <Aviso
          titulo="No se pudo cargar"
          mensaje="Revisa el espacio del teléfono e intenta de nuevo."
          icono="alert-circle-outline"
          accion="Reintentar"
          iconoAccion="refresh"
          onAccion={recargar}
        />
      ) : !datos ? (
        <Cargando filas={3} />
      ) : datos.grupos.length === 0 ? (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} className="gap-[12px]">
              <Image
                source={imagenes.ilustraciones.bienvenida}
                style={estilos.bienvenida}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
              <Text className="text-[22px] font-extra text-tinta dark:text-noche-tinta text-center">¡Te damos la bienvenida!</Text>
              <Text className="text-[14.5px] text-gris dark:text-noche-gris text-center leading-[20px]">
                Organiza tu pasanaku sin cuaderno: quién pone, a quién le toca y quién debe, ronda
                tras ronda.
              </Text>
              <Pasos />
              <BotonDegradado
                texto="Crear mi primer pasanaku"
                icono="add-circle-outline"
                onPress={() => router.push('/pasanaku-form')}
              />
            </Hoja>
          </Aparece>
        </>
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva className="gap-[12px]">
              <View className="flex-row items-center gap-[12px]">
                <Image
                  source={imagenes.logo}
                  style={estilos.logo}
                  accessibilityIgnoresInvertColors
                />
                <View className="flex-1">
                  <Text className="text-[17px] font-extra text-tinta dark:text-noche-tinta">Por cobrar en las rondas en curso</Text>
                  <Text className="text-[13.5px] text-gris dark:text-noche-gris">
                    {enCurso.length}{' '}
                    {enCurso.length === 1 ? 'pasanaku en curso' : 'pasanakus en curso'}
                  </Text>
                </View>
              </View>
              <Contador
                valor={porCobrar}
                className="text-[40px] font-extra text-tinta dark:text-noche-tinta -tracking-[1px]"
                adjustsFontSizeToFit
                numberOfLines={1}
              />
              <View className="flex-row gap-[8px]">
                <DatoChip
                  icono="alert-circle"
                  etiqueta="Atrasado"
                  valor={formatearMonto(atrasado)}
                  tono={atrasado > 0 ? 'peligro' : 'exito'}
                />
                <DatoChip
                  icono="people"
                  etiqueta="Pendientes"
                  valor={`${pendientes} ${pendientes === 1 ? 'aporte' : 'aportes'}`}
                />
              </View>
            </Hoja>
          </Aparece>

          <Aparece indice={1} className="flex-row gap-[12px]">
            <AccesoRapido
              icono="add-circle"
              titulo="Nuevo"
              detalle="pasanaku"
              onPress={() => router.push('/pasanaku-form')}
            />
            <AccesoRapido
              icono="cash"
              titulo="Cobrar"
              detalle={`${pendientes} pendientes`}
              onPress={() => router.push('/cobros')}
            />
            <AccesoRapido
              icono="ribbon"
              titulo="Puntualidad"
              detalle="por persona"
              onPress={() => router.push('/personas')}
            />
          </Aparece>
          <Aparece indice={1} className="flex-row gap-[12px]">
            <AccesoRapido
              icono="stats-chart"
              titulo="Estadísticas"
              detalle="con gráficos"
              onPress={() => router.push('/estadisticas')}
            />
            <AccesoRapido
              icono="time"
              titulo="Historial"
              detalle="movimientos"
              onPress={() => router.push('/historial')}
            />
            <AccesoRapido
              icono="chatbubbles"
              titulo="Reclamos"
              detalle="y ayuda"
              onPress={() => router.push('/reclamos')}
            />
          </Aparece>

          {enCurso.length ? (
            <Aparece indice={2} className="gap-[12px]">
              <TituloSeccion
                titulo="Próximas entregas"
                subtitulo="La ronda en curso de cada pasanaku"
              />
              <Hoja relleno={espacios.m}>
                {enCurso.map((g, i) => {
                  const r = g.resumen;
                  const actual = r.actual!;
                  const benef = g.participantes.find((p) => p.id === actual.beneficiarioId);
                  return (
                    <View key={g.grupo.id}>
                      {i > 0 ? <Separador /> : null}
                      <Pulsa
                        onPress={() => router.push(`/ronda/${actual.id}`)}
                        accessibilityLabel={`${g.grupo.nombre}, ronda ${actual.numero}, recibe ${benef?.nombre ?? 'sin asignar'}`}
                        className="flex-row items-center gap-[12px] py-[8px] min-h-[64px]"
                      >
                        <Avatar nombre={benef?.nombre ?? '?'} />
                        <View className="flex-1 gap-[4px]">
                          <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                            {benef?.nombre ?? 'Sin asignar'}
                          </Text>
                          <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                            {g.grupo.nombre} · Ronda {actual.numero} · {fechaMedia(actual.fecha)} (
                            {cuando(actual.fecha, hoy)})
                          </Text>
                          <Progreso valor={r.pozo ? r.recaudadoActual / r.pozo : 0} alto={7} />
                        </View>
                        <View className="items-end">
                          <Text className="text-[15px] font-extra text-marca dark:text-noche-marca">
                            {formatearMonto(r.recaudadoActual)}
                          </Text>
                          <Text className="text-[12.5px] text-gris dark:text-noche-gris">de {formatearMonto(r.pozo)}</Text>
                        </View>
                      </Pulsa>
                    </View>
                  );
                })}
              </Hoja>
            </Aparece>
          ) : null}

          <Aparece indice={3} className="gap-[12px]">
            <TituloSeccion
              titulo="Tus pasanakus"
              subtitulo="Toca la estrella para tenerlo a mano"
              accion="Ver todos"
              onAccion={() => router.push('/pasanakus')}
            />
            <Chips<'favoritos' | 'recientes'>
              etiqueta="Mostrar"
              valor={vista}
              onCambiar={setVista}
              opciones={[
                {
                  valor: 'favoritos',
                  texto: 'Favoritos',
                  icono: 'star',
                  contador: datos.favoritos.length,
                },
                { valor: 'recientes', texto: 'Recientes', icono: 'time-outline' },
              ]}
            />
            {(() => {
              const lista =
                vista === 'favoritos'
                  ? datos.grupos.filter((g) => datos.favoritos.includes(g.grupo.id))
                  : datos.grupos.slice(0, 3);
              if (!lista.length)
                return (
                  <Aviso
                    titulo="Sin favoritos todavía"
                    mensaje="Marca con la estrella los pasanakus que más usas y aparecen acá."
                    imagen={imagenes.vacios.favoritos}
                    accion="Ver recientes"
                    onAccion={() => setVista('recientes')}
                  />
                );
              return (
                <Rejilla>
                  {lista.map((g, i) => {
                    const fav = datos.favoritos.includes(g.grupo.id);
                    return (
                      <Aparece key={g.grupo.id} indice={i}>
                        <TarjetaPasanaku
                          nombre={g.grupo.nombre}
                          categoria={g.grupo.categoria}
                          monto={g.grupo.monto_aporte}
                          frecuencia={g.grupo.frecuencia}
                          participantes={g.participantes.length}
                          resumen={g.resumen}
                          onPress={() => router.push(`/pasanaku/${g.grupo.id}`)}
                          favorito={fav}
                          onFavorito={async () => {
                            const ahora = await alternarFavorito(db, usuarioId, g.grupo.id);
                            toast({
                              texto: ahora ? 'Agregado a favoritos' : 'Quitado de favoritos',
                              icono: ahora ? 'star' : 'star-outline',
                            });
                            void recargar();
                          }}
                        />
                      </Aparece>
                    );
                  })}
                </Rejilla>
              );
            })()}
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  logo: { width: 56, height: 56, borderRadius: 16 },
  bienvenida: { width: '100%', height: 190 },
});
