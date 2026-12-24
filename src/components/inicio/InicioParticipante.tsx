import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';

import { DatoChip, ImagenCategoria } from '../pasanaku';
import { Text } from '../Texto';
import { AccesoRapido, Aparece, Aviso, Cargando, Contador, Hoja, Insignia, Pantalla, Pulsa, Rejilla, TituloSeccion } from '../ui';
import { useCarga } from '../useCarga';
import { misPasanakus } from '../../db/consultas';
import { cuando, fechaMedia } from '../../lib/fechas';
import { formatearMonto, hoyISO } from '../../lib/format';
import { ESTADOS_APORTE, necesitaAceptar, redondear } from '../../lib/pasanaku';
import { colores } from '../../theme';
import { imagenes } from '../../ui/imagenes';
import { espacios } from '../../ui/tokens';
import type { PropsInicio } from './InicioOrganizador';

/** Inicio del participante: lo que debe, su próximo turno y sus pasanakus. */
export function InicioParticipante({ usuarioId, encabezado }: PropsInicio) {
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
});
