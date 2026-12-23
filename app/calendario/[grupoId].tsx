import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Cargando, Chips, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { cargarGrupo, guardarCalendario, intercambiarTurnos, type Ronda } from '../../src/db/consultas';
import { cuando, fechaMedia } from '../../src/lib/fechas';
import { hoyISO } from '../../src/lib/format';
import { fechasRondas, MENSAJES, ordenCupos, sortearCupos, textoFrecuencia, validarCalendario, validarIntercambio } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../../src/ui/tokens';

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
    setPrevia(m === 'sorteo' ? sortearCupos(base) : base);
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
              <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
                <Image source={modo === 'sorteo' ? imagenes.ilustraciones.sorteo : imagenes.ilustraciones.calendario} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
                <TituloSeccion titulo="¿Cómo se ordenan los turnos?" subtitulo={`${ordenCupos(datos.participantes).length} rondas ${textoFrecuencia(datos.grupo.frecuencia).toLowerCase()}es desde el ${fechaMedia(datos.grupo.fecha_inicio)}`} />
                <Chips<Modo>
                  etiqueta="Forma de ordenar"
                  valor={previa ? modo : null}
                  onCambiar={armar}
                  opciones={[
                    { valor: 'lista', texto: 'Orden de la lista', icono: 'list' },
                    { valor: 'sorteo', texto: 'Sorteo', icono: 'shuffle' },
                  ]}
                />
                {previa && modo === 'sorteo' ? <BotonDegradado texto="Sortear de nuevo" icono="dice-outline" variante="contorno" onPress={() => armar('sorteo')} /> : null}
                {rehacer ? <BotonDegradado texto="Cancelar" icono="close" variante="contorno" onPress={() => { setRehacer(false); setPrevia(null); }} /> : null}
              </Hoja>
            </Aparece>
            {previa ? (
              <Aparece indice={1} style={{ gap: espacios.m }}>
                <TituloSeccion titulo="Vista previa" subtitulo="Revísala antes de guardar" />
                <Hoja relleno={espacios.m}>
                  {previa.map((pid, i) => (
                    <View key={i}>
                      {i > 0 ? <Separador /> : null}
                      <View style={estilos.fila}>
                        <View style={estilos.numero}>
                          <Text style={estilos.numeroTexto}>{i + 1}</Text>
                        </View>
                        <Avatar nombre={nombre(pid)} tamano={38} />
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {nombre(pid)}
                        </Text>
                        <Text style={estilos.fecha}>{fechaMedia(fechas[i])}</Text>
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
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.s }}>
              <TituloSeccion titulo={`${datos.rondas.length} rondas · ${textoFrecuencia(datos.grupo.frecuencia)}`} subtitulo={elegida ? `Elegiste la ronda ${elegida.numero}: toca con cuál intercambiar` : 'Para intercambiar, toca dos rondas pendientes'} />
              <Text style={estilos.nota}>{MENSAJES.RP02}</Text>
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
                    <Pulsa onPress={() => tocarRonda(r)} accessibilityLabel={`Ronda ${r.numero}, ${nombre(r.beneficiario_id)}, ${fechaMedia(r.fecha)}`} accessibilityState={{ selected: seleccionada }} style={[estilos.fila, seleccionada && estilos.seleccionada]}>
                      <View style={[estilos.numero, r.entregada_en ? estilos.numeroHecho : null]}>
                        <Text style={[estilos.numeroTexto, r.entregada_en ? { color: colores.exito } : null]}>{r.numero}</Text>
                      </View>
                      <Avatar nombre={nombre(r.beneficiario_id)} tamano={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {nombre(r.beneficiario_id)}
                        </Text>
                        <Text style={estilos.fecha}>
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
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, paddingHorizontal: espacios.xs, minHeight: 56, borderRadius: radios.boton },
  seleccionada: { backgroundColor: colores.crema },
  numero: { width: 32, height: 32, borderRadius: 16, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  numeroHecho: { backgroundColor: '#DCFCE7' },
  numeroTexto: { fontFamily: fuentes.extra, color: colores.secundario, fontSize: 14 },
  nombre: { flex: 1, fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  fecha: { fontSize: 12.5, color: neutros.gris },
  nota: { fontSize: 12.5, color: neutros.gris },
});
