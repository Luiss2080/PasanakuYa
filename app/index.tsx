import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { AvatarUsuario } from '../src/components/AvatarUsuario';
import { Avatar, DatoChip, ImagenCategoria, Progreso, TarjetaPasanaku } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { AccesoRapido, Aparece, Aviso, BotonDegradado, BotonRedondo, Cargando, Chips, Contador, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Rejilla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { useAvisos, useRecordatorios } from '../src/components/useAvisos';
import { useCarga } from '../src/components/useCarga';
import { listarCobros, listarGrupos, misPasanakus, resumenDe } from '../src/db/consultas';
import { alternarFavorito, listarFavoritos } from '../src/db/extras';
import { cuando, fechaMedia, saludo } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { ESTADOS_APORTE, necesitaAceptar, redondear } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';
import { usePaleta } from '../src/components/vista';

export default function Inicio() {
  const { usuario, salir, nombreRol } = useSesion();
  const { confirmar } = useDialogos();
  const { sinLeer } = useAvisos();
  useRecordatorios();
  if (!usuario) return null;

  async function confirmarSalida() {
    if (
      await confirmar({
        titulo: 'Cerrar sesión',
        mensaje: '¿Quieres salir de PasanakuYa? Tus datos quedan guardados en el teléfono.',
        icono: 'log-out-outline',
        textoAceptar: 'Salir',
      })
    )
      void salir();
  }

  const encabezado = () => (
    <EncabezadoApp
      titulo={usuario.nombre.split(' ')[0]}
      subtitulo={`${saludo()} · ${nombreRol}`}
      solape={36}
      altoMinimo={150}
      izquierda={
        <Pulsa onPress={() => router.push('/ajustes')} accessibilityLabel="Mi perfil">
          <AvatarUsuario nombre={usuario.nombre} avatar={usuario.avatar} />
        </Pulsa>
      }
      acciones={
        <>
          <BotonRedondo
            icono="notifications-outline"
            etiqueta={sinLeer ? `Avisos, ${sinLeer} sin leer` : 'Avisos'}
            contador={sinLeer || undefined}
            onPress={() => router.push('/notificaciones')}
          />
          <BotonRedondo
            icono="log-out-outline"
            etiqueta="Cerrar sesión"
            onPress={confirmarSalida}
          />
        </>
      }
    />
  );

  return usuario.rol === 'organizador' ? (
    <InicioOrganizador usuarioId={usuario.id} encabezado={encabezado} />
  ) : (
    <InicioParticipante usuarioId={usuario.id} encabezado={encabezado} />
  );
}

type PropsInicio = { usuarioId: number; encabezado: () => ReactNode };

/** Inicio del organizador: lo que falta cobrar, accesos, próximas entregas y sus pasanakus. */
function InicioOrganizador({ usuarioId, encabezado }: PropsInicio) {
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

function Pasos() {
  const pal = usePaleta();
  const pasos: [keyof typeof Ionicons.glyphMap, string][] = [
    ['add-circle', 'Crea el pasanaku con el monto y la frecuencia'],
    ['people', 'Suma a los participantes y sus cupos'],
    ['shuffle', 'Sortea los turnos y registra cada aporte'],
  ];
  return (
    <View className="gap-[8px]">
      {pasos.map(([icono, texto], i) => (
        <View key={texto} className="flex-row items-center gap-[8px] bg-fondo-claro dark:bg-noche-fondo rounded-pildora py-[8px] px-[10px]">
          <View className="w-[24px] h-[24px] rounded-[12px] bg-marca items-center justify-center">
            <Text className="text-white font-extra text-[12.5px]">{i + 1}</Text>
          </View>
          <Ionicons name={icono} size={18} color={pal.marca} />
          <Text className="flex-1 text-[13.5px] font-negrita text-tinta dark:text-noche-tinta">{texto}</Text>
        </View>
      ))}
    </View>
  );
}

/** Inicio del participante: lo que debe, su próximo turno y sus pasanakus. */
function InicioParticipante({ usuarioId, encabezado }: PropsInicio) {
  const db = useSQLiteContext();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() =>
    misPasanakus(db, usuarioId),
  );
  const hoy = hoyISO();
  const debo = redondear((datos ?? []).reduce((s, m) => s + m.vista.debo, 0));
  const conDeuda = (datos ?? []).filter((m) => m.vista.debo > 0).length;
  const proximo = (datos ?? [])
    .flatMap((m) => m.vista.calendario.filter((c) => c.esYo && !c.entregada))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const reglasPendientes = (datos ?? []).filter((m) =>
    necesitaAceptar(m.regla?.version ?? null, m.versionAceptada),
  );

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
          mensaje="Intenta de nuevo."
          icono="alert-circle-outline"
          accion="Reintentar"
          onAccion={recargar}
        />
      ) : !datos ? (
        <Cargando filas={3} />
      ) : datos.length === 0 ? (
        <Aviso
          titulo="Todavía no estás en ningún pasanaku"
          mensaje="Cuando el organizador te sume y te dé acceso, vas a ver acá tu turno y tus aportes."
          imagen={imagenes.vacios.pasanakus}
        />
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
                  <Text className="text-[17px] font-extra text-tinta dark:text-noche-tinta">
                    {debo > 0 ? 'Tienes aportes vencidos' : 'Estás al día'}
                  </Text>
                  <Text className="text-[13.5px] text-gris dark:text-noche-gris">
                    {debo > 0
                      ? `En ${conDeuda} de tus ${datos.length} ${datos.length === 1 ? 'pasanaku' : 'pasanakus'}`
                      : `En ${datos.length === 1 ? 'tu pasanaku' : `tus ${datos.length} pasanakus`}`}
                  </Text>
                </View>
              </View>
              {debo > 0 ? (
                <Contador
                  valor={debo}
                  className="text-[40px] font-extra -tracking-[1px] text-peligro dark:text-[#F87171]"
                  adjustsFontSizeToFit
                  numberOfLines={1}
                />
              ) : (
                <Text className="text-[40px] font-extra text-tinta dark:text-noche-tinta -tracking-[1px]" adjustsFontSizeToFit numberOfLines={1}>
                  ¡Todo pagado!
                </Text>
              )}
              <View className="flex-row gap-[8px]">
                <DatoChip
                  icono="gift"
                  etiqueta="Tu próximo pozo"
                  valor={proximo ? fechaMedia(proximo.fecha) : 'Ya cobraste'}
                />
                <DatoChip icono="albums" etiqueta="Pasanakus" valor={String(datos.length)} />
              </View>
            </Hoja>
          </Aparece>

          <Aparece indice={1} className="flex-row gap-[12px]">
            <AccesoRapido
              icono="time"
              titulo="Historial"
              detalle="tus aportes"
              onPress={() => router.push('/historial')}
            />
            <AccesoRapido
              icono="stats-chart"
              titulo="Mi ahorro"
              detalle="con gráficos"
              onPress={() => router.push('/estadisticas')}
            />
            <AccesoRapido
              icono="help-buoy"
              titulo="Ayuda"
              detalle="y reclamos"
              onPress={() => router.push('/ayuda')}
            />
          </Aparece>

          {reglasPendientes.length ? (
            <Aparece indice={1}>
              <Pulsa
                onPress={() => router.push(`/mi/${reglasPendientes[0].participanteId}`)}
                accessibilityLabel="Reglas nuevas para aceptar"
                className="flex-row items-center gap-[12px] bg-[#FFFBEB] dark:bg-[rgba(217,119,6,0.16)] border-[#FDE68A] dark:border-[rgba(217,119,6,0.4)] border-[1.5px] rounded-tarjeta p-[16px]"
              >
                <Ionicons name="document-text" size={22} color={colores.aviso} />
                <View className="flex-1">
                  <Text className="text-[15px] font-extra text-[#92400E] dark:text-[#FCD34D]">Hay reglas nuevas para aceptar</Text>
                  <Text className="text-[13px] text-[#B45309] dark:text-[#FCD34D]">
                    {reglasPendientes.map((m) => m.datos.grupo.nombre).join(', ')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colores.aviso} />
              </Pulsa>
            </Aparece>
          ) : null}

          <Aparece indice={2} className="gap-[12px]">
            <TituloSeccion titulo="Mis pasanakus" subtitulo="Toca uno para ver el calendario" />
            <Rejilla>
              {datos.map((m) => {
                const actual = m.vista.calendario.find((c) => !c.entregada);
                const estado = actual ? ESTADOS_APORTE[actual.miEstado] : null;
                return (
                  <Pulsa
                    key={m.participanteId}
                    onPress={() => router.push(`/mi/${m.participanteId}`)}
                    accessibilityLabel={m.datos.grupo.nombre}
                    className="bg-white dark:bg-noche-superficie rounded-tarjeta p-[16px] gap-[12px] shadow-hoja"
                  >
                    <View className="flex-row items-center gap-[12px]">
                      <ImagenCategoria valor={m.datos.grupo.categoria} />
                      <View className="flex-1">
                        <Text className="text-[17px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {m.datos.grupo.nombre}
                        </Text>
                        <Text className="text-[13.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                          Organiza {m.organizador} · tu cuota {formatearMonto(m.vista.yo.cuota)}
                        </Text>
                      </View>
                    </View>
                    <View className="flex-row flex-wrap gap-[8px]">
                      <Insignia
                        texto={`Tu turno: ronda ${m.vista.misTurnos.join(' y ') || '—'}`}
                        icono="gift"
                      />
                      {actual && estado ? (
                        <Insignia
                          texto={`Ronda ${actual.numero}: ${estado.texto}`}
                          tono={estado.tono}
                        />
                      ) : (
                        <Insignia texto="Terminado" tono="exito" />
                      )}
                      {m.vista.debo > 0 ? (
                        <Insignia
                          texto={`Debes ${formatearMonto(m.vista.debo)}`}
                          tono="peligro"
                          icono="alert-circle"
                        />
                      ) : null}
                    </View>
                    {actual ? (
                      <Text className="text-[13.5px] text-gris dark:text-noche-gris">
                        Ronda {actual.numero} · {fechaMedia(actual.fecha)} (
                        {cuando(actual.fecha, hoy)}) ·{' '}
                        {actual.esYo ? 'te toca a ti' : `recibe ${actual.beneficiario}`}
                      </Text>
                    ) : null}
                  </Pulsa>
                );
              })}
            </Rejilla>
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
