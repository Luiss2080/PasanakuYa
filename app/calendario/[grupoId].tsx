import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Cargando, Chips, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, RuletaSorteo, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { cargarGrupo, guardarCalendario, intercambiarTurnos, type Ronda } from '../../src/db/consultas';
import { cuando, fechaMedia } from '../../src/lib/fechas';
import { hoyISO } from '../../src/lib/format';
import { fechasRondas, MENSAJES, ordenCupos, sortearCupos, textoFrecuencia, validarCalendario, validarIntercambio } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios } from '../../src/ui/tokens';

type Modo = 'lista' | 'sorteo';

/** Calendario de turnos (HU-02): generar por orden de la lista o por sorteo, e intercambiar turnos (RP-02). */
export default function Calendario() {
  const db = useSQLiteContext();
  const { grupoId } = useLocalSearchParams<{ grupoId: string }>();
  const gid = Number(grupoId);
  const { avisar, confirmar } = useDialogos();
  const { datos, error, recargar } = useCarga(() => cargarGrupo(db, gid));
  const [modo, setModo] = useState<Modo>('lista');
  const [previa, setPrevia] = useState<number[] | null>(null);
  /** Sorteo en curso: la ruleta gira y al terminar muestra la vista previa. */
  const [sorteo, setSorteo] = useState<{ orden: number[]; vuelta: number } | null>(null);
  const [rehacer, setRehacer] = useState(false);
  const [elegida, setElegida] = useState<Ronda | null>(null);
  const [guardando, setGuardando] = useState(false);
  const hoy = hoyISO();

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Calendario" onAtras={() => router.back()} />}>
        <Aviso titulo="Este pasanaku ya no existe" imagen={imagenes.vacios.busqueda} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  const nombre = (id: number | null) => datos?.participantes.find((p) => p.id === id)?.nombre ?? 'Sin asignar';
  const empezado = !!datos && (datos.aportes.length > 0 || datos.rondas.some((r) => r.entregada_en));
  const generando = !!datos && (datos.rondas.length === 0 || rehacer);

  function armar(m: Modo) {
    if (!datos) return;
    setModo(m);
    const base = ordenCupos(datos.participantes);
    if (m === 'sorteo') {
      setPrevia(null);
      setSorteo({ orden: sortearCupos(base), vuelta: (sorteo?.vuelta ?? 0) + 1 });
    } else {
      setSorteo(null);
      setPrevia(base);
    }
  }

  async function guardar() {
    if (!datos || !previa) return;
    const e = validarCalendario(previa, datos.participantes);
    if (e) {
      void avisar({ titulo: 'No se puede generar', mensaje: e, tipo: 'aviso' });
      return;
    }
    setGuardando(true);
    try {
      await guardarCalendario(db, gid, previa);
      setPrevia(null);
      setSorteo(null);
      setRehacer(false);
      await recargar();
      void avisar({ titulo: 'Calendario guardado', mensaje: `${previa.length} rondas ${textoFrecuencia(datos.grupo.frecuencia).toLowerCase()}es desde el ${fechaMedia(datos.grupo.fecha_inicio)}. ${MENSAJES.RP02}`, tipo: 'exito' });
    } catch (err) {
      void avisar({ titulo: 'No se pudo guardar. Intenta de nuevo.', mensaje: err instanceof Error ? err.message : undefined, tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function tocarRonda(r: Ronda) {
    if (r.entregada_en) {
      void avisar({ titulo: `Ronda ${r.numero} entregada`, mensaje: 'Una ronda ya entregada no se puede cambiar.', tipo: 'info' });
      return;
    }
    if (!elegida) {
      setElegida(r);
      return;
    }
    if (elegida.id === r.id) {
      setElegida(null);
      return;
    }
    const e = validarIntercambio({ numero: elegida.numero, entregada: !!elegida.entregada_en }, { numero: r.numero, entregada: !!r.entregada_en });
    if (e) {
      void avisar({ titulo: 'No se puede intercambiar', mensaje: e, tipo: 'aviso' });
      return;
    }
    const ok = await confirmar({
      titulo: 'Intercambiar turnos',
      mensaje: `${nombre(elegida.beneficiario_id)} pasa a la ronda ${r.numero} (${fechaMedia(r.fecha)}) y ${nombre(r.beneficiario_id)} a la ronda ${elegida.numero} (${fechaMedia(elegida.fecha)}).`,
      icono: 'swap-vertical',
      textoAceptar: 'Intercambiar',
    });
    setElegida(null);
    if (!ok) return;
    try {
      await intercambiarTurnos(db, elegida.id, r.id);
      await recargar();
    } catch (err) {
      void avisar({ titulo: 'No se pudo intercambiar', mensaje: err instanceof Error ? err.message : undefined, tipo: 'error' });
    }
  }

  const fechas = datos && previa ? fechasRondas(datos.grupo.fecha_inicio, datos.grupo.frecuencia, previa.length) : [];

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo="Calendario de turnos"
          subtitulo={datos?.grupo.nombre}
          onAtras={() => router.back()}
          acciones={datos && datos.rondas.length && !empezado && !rehacer ? <BotonRedondo icono="shuffle" etiqueta="Volver a generar" onPress={() => setRehacer(true)} /> : undefined}
        />
      }
      pie={generando && previa ? <BotonDegradado texto="Guardar calendario" icono="checkmark-circle-outline" onPress={guardar} cargando={guardando} /> : undefined}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : generando ? (
        datos.participantes.length < 2 ? (
          <Aviso titulo="Faltan participantes" mensaje="Se necesitan al menos 2 personas para armar los turnos." imagen={imagenes.vacios.participantes} accion="Sumar participantes" onAccion={() => router.replace(`/participantes/${gid}`)} />
        ) : (
          <>
            <Aparece>
              <Hoja relleno={espacios.xl} curva className="gap-[12px]">
                {modo === 'sorteo' && sorteo ? (
                  <RuletaSorteo
                    key={sorteo.vuelta}
                    nombres={datos.participantes.map((p) => p.nombre)}
                    ganador={Math.max(0, datos.participantes.findIndex((p) => p.id === sorteo.orden[0]))}
                    onTerminar={() => setPrevia(sorteo.orden)}
                  />
                ) : (
                  <Image source={modo === 'sorteo' ? imagenes.ilustraciones.sorteo : imagenes.ilustraciones.calendario} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
                )}
                <TituloSeccion titulo="¿Cómo se ordenan los turnos?" subtitulo={`${ordenCupos(datos.participantes).length} rondas ${textoFrecuencia(datos.grupo.frecuencia).toLowerCase()}es desde el ${fechaMedia(datos.grupo.fecha_inicio)}`} />
                <Chips<Modo>
                  etiqueta="Forma de ordenar"
                  valor={previa || sorteo ? modo : null}
                  onCambiar={armar}
                  opciones={[
                    { valor: 'lista', texto: 'Orden de la lista', icono: 'list' },
                    { valor: 'sorteo', texto: 'Sorteo', icono: 'shuffle' },
                  ]}
                />
                {previa && modo === 'sorteo' ? <BotonDegradado texto="Sortear de nuevo" icono="dice-outline" variante="contorno" onPress={() => armar('sorteo')} /> : null}
                {rehacer ? <BotonDegradado texto="Cancelar" icono="close" variante="contorno" onPress={() => { setRehacer(false); setPrevia(null); setSorteo(null); }} /> : null}
              </Hoja>
            </Aparece>
            {previa ? (
              <Aparece indice={1} className="gap-[12px]">
                <TituloSeccion titulo="Vista previa" subtitulo="Revísala antes de guardar" />
                <Hoja relleno={espacios.m}>
                  {previa.map((pid, i) => (
                    <View key={i}>
                      {i > 0 ? <Separador /> : null}
                      <View className="flex-row items-center gap-[12px] py-[8px] px-[4px] min-h-[56px] rounded-boton">
                        <View className="w-[32px] h-[32px] rounded-campo bg-crema dark:bg-noche-suave items-center justify-center">
                          <Text className="font-extra text-marca dark:text-noche-marca text-[14px]">{i + 1}</Text>
                        </View>
                        <Avatar nombre={nombre(pid)} tamano={38} />
                        <Text className="flex-1 text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {nombre(pid)}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris">{fechaMedia(fechas[i])}</Text>
                      </View>
                    </View>
                  ))}
                </Hoja>
              </Aparece>
            ) : null}
          </>
        )
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva className="gap-[8px]">
              <TituloSeccion titulo={`${datos.rondas.length} rondas · ${textoFrecuencia(datos.grupo.frecuencia)}`} subtitulo={elegida ? `Elegiste la ronda ${elegida.numero}: toca con cuál intercambiar` : 'Para intercambiar, toca dos rondas pendientes'} />
              <Text className="text-[12.5px] text-gris dark:text-noche-gris">{MENSAJES.RP02}</Text>
            </Hoja>
          </Aparece>
          <Aparece indice={1}>
            <Hoja relleno={espacios.m}>
              {datos.rondas.map((r, i) => {
                const actual = !r.entregada_en && datos.rondas.slice(0, i).every((x) => x.entregada_en);
                const seleccionada = elegida?.id === r.id;
                return (
                  <View key={r.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => tocarRonda(r)} accessibilityLabel={`Ronda ${r.numero}, ${nombre(r.beneficiario_id)}, ${fechaMedia(r.fecha)}`} accessibilityState={{ selected: seleccionada }} className={`flex-row items-center gap-[12px] py-[8px] px-[4px] min-h-[56px] rounded-boton ${seleccionada ? 'bg-crema dark:bg-noche-suave' : ''}`}>
                      <View className={`w-[32px] h-[32px] rounded-campo items-center justify-center ${r.entregada_en ? 'bg-[#DCFCE7] dark:bg-[rgba(22,163,74,0.18)]' : 'bg-crema dark:bg-noche-suave'}`}>
                        <Text className="font-extra text-marca dark:text-noche-marca text-[14px]" style={r.entregada_en ? { color: colores.exito } : null}>{r.numero}</Text>
                      </View>
                      <Avatar nombre={nombre(r.beneficiario_id)} tamano={38} />
                      <View className="flex-1">
                        <Text className="flex-1 text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {nombre(r.beneficiario_id)}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris">
                          {fechaMedia(r.fecha)} · {cuando(r.fecha, hoy)}
                        </Text>
                      </View>
                      <Insignia texto={r.entregada_en ? 'Entregada' : actual ? 'En curso' : seleccionada ? 'Elegida' : 'Pendiente'} tono={r.entregada_en ? 'exito' : actual || seleccionada ? 'marca' : 'neutro'} icono={seleccionada ? 'swap-vertical' : undefined} />
                    </Pulsa>
                  </View>
                );
              })}
            </Hoja>
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  ilustracion: { width: '100%', height: 150 },
});
