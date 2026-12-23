import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Image, RefreshControl, StyleSheet, View } from 'react-native';

import { Avatar, DatoChip, ImagenCategoria, Progreso } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { AccesoRapido, Aparece, Aviso, BotonDegradado, BotonRedondo, Cargando, EncabezadoApp, Hoja, Insignia, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { aceptacionesGrupo, borrarGrupo, cargarGrupo, deudasDe, reglaVigente, resumenDe } from '../../src/db/consultas';
import { abrirWhatsapp } from '../../src/lib/compartir';
import { cuando, fechaMedia } from '../../src/lib/fechas';
import { formatearMonto, hoyISO } from '../../src/lib/format';
import { ESTADOS_GRUPO, necesitaAceptar, textoFrecuencia, textoRecordatorio, textoResumen } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { categoria, imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../../src/ui/tokens';

/** Detalle del pasanaku: pozo, avance, ronda en curso, accesos, deudores y próximas rondas. */
export default function DetallePasanaku() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const grupoId = Number(id);
  const { avisar, confirmar, opciones } = useDialogos();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => {
    const d = await cargarGrupo(db, grupoId);
    if (!d) return null;
    const regla = await reglaVigente(db, grupoId);
    const acept = await aceptacionesGrupo(db, grupoId);
    return { ...d, resumen: resumenDe(d), deudas: deudasDe(d), regla, faltanAceptar: acept.filter((a) => necesitaAceptar(regla?.version ?? null, a.version)).length };
  });
  const hoy = hoyISO();

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Pasanaku" onAtras={() => router.back()} />}>
        <Aviso titulo="Este pasanaku ya no existe" mensaje="Puede que lo hayas borrado." imagen={imagenes.vacios.busqueda} accion="Ir a mis pasanakus" onAccion={() => router.replace('/pasanakus')} />
      </Pantalla>
    );
  }

  const g = datos?.grupo;
  const r = datos?.resumen;
  const nombre = (pid: number | null) => datos?.participantes.find((p) => p.id === pid)?.nombre ?? 'Sin asignar';

  async function compartirResumen() {
    if (!datos) return;
    const proximas = datos.rondas.filter((x) => !x.entregada_en).slice(0, 4).map((x) => ({ numero: x.numero, fecha: x.fecha, nombre: nombre(x.beneficiario_id) }));
    await abrirWhatsapp(null, textoResumen({ grupo: datos.grupo.nombre, monto: datos.grupo.monto_aporte, frecuencia: datos.grupo.frecuencia, resumen: datos.resumen, proximas }));
  }

  async function borrar() {
    if (!datos) return;
    const ok = await confirmar({
      titulo: 'Borrar pasanaku',
      mensaje: `¿Seguro que quieres borrarlo? Se borran ${datos.participantes.length} participantes, ${datos.rondas.length} rondas y ${datos.aportes.length} aportes. Esta acción no se puede deshacer.`,
      icono: 'trash-outline',
      textoAceptar: 'Borrar',
      peligro: true,
    });
    if (!ok) return;
    try {
      await borrarGrupo(db, grupoId);
      router.replace('/pasanakus');
    } catch {
      void avisar({ titulo: 'No se pudo borrar. Intenta de nuevo.', tipo: 'error' });
    }
  }

  function menu() {
    opciones('Opciones del pasanaku', [
      { icono: 'create-outline', texto: 'Editar datos', detalle: 'Nombre, categoría, aporte y fechas', onPress: () => router.push({ pathname: '/pasanaku-form', params: { id: String(grupoId) } }) },
      { icono: 'logo-whatsapp', texto: 'Compartir resumen', detalle: 'Avance y próximos turnos por WhatsApp', onPress: () => void compartirResumen() },
      { icono: 'trash-outline', texto: 'Borrar pasanaku', detalle: 'Con sus rondas y aportes', peligro: true, onPress: () => void borrar() },
    ]);
  }

  const actual = r?.actual ?? null;
  const rondaEnCurso = actual ? datos?.rondas.find((x) => x.id === actual.id) : undefined;

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo={g?.nombre ?? 'Pasanaku'}
          subtitulo={g ? `${categoria(g.categoria).texto} · ${textoFrecuencia(g.frecuencia)} · ${formatearMonto(g.monto_aporte)}` : undefined}
          onAtras={() => (router.canGoBack() ? router.back() : router.replace('/pasanakus'))}
          acciones={<BotonRedondo icono="ellipsis-horizontal" etiqueta="Opciones" onPress={menu} />}
        />
      }
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intenta de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={recargar} />
      ) : !datos || !g || !r ? (
        <Cargando filas={4} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View style={estilos.fila}>
                <ImagenCategoria valor={g.categoria} tamano={56} />
                <View style={{ flex: 1 }}>
                  <View style={estilos.etiquetaFila}>
                    <Text style={estilos.etiqueta}>Pozo por ronda</Text>
                    <Insignia texto={ESTADOS_GRUPO[r.estado].texto} tono={ESTADOS_GRUPO[r.estado].tono} />
                  </View>
                  <Text style={estilos.pozo} adjustsFontSizeToFit numberOfLines={1}>
                    {formatearMonto(r.pozo)}
                  </Text>
                </View>
              </View>
              {g.descripcion ? <Text style={estilos.descripcion}>{g.descripcion}</Text> : null}
              <Progreso valor={r.progreso} />
              <Text style={estilos.etiqueta}>
                {r.rondas ? `${r.entregadas} de ${r.rondas} rondas entregadas · ${r.cupos} cupos` : `${r.cupos} cupos · calendario sin generar`}
              </Text>
              <View style={estilos.chips}>
                <DatoChip icono="wallet" etiqueta="Recaudado" valor={formatearMonto(r.recaudadoTotal)} />
                <DatoChip icono="alert-circle" etiqueta="Atrasado" valor={formatearMonto(r.deudaVencida)} tono={r.deudaVencida > 0 ? 'peligro' : 'exito'} />
              </View>
            </Hoja>
          </Aparece>

          <Aparece indice={1} style={estilos.accesos}>
            <AccesoRapido icono="people" titulo="Personas" detalle={`${datos.participantes.length} en el grupo`} onPress={() => router.push(`/participantes/${grupoId}`)} />
            <AccesoRapido icono="calendar" titulo="Turnos" detalle={r.rondas ? `${r.rondas} rondas` : 'Generar'} onPress={() => router.push(`/calendario/${grupoId}`)} />
            <AccesoRapido icono="document-text" titulo="Reglas" detalle={datos.regla ? (datos.faltanAceptar ? `${datos.faltanAceptar} sin aceptar` : `v${datos.regla.version} aceptada`) : 'Sin reglas'} onPress={() => router.push(`/reglas/${grupoId}`)} />
          </Aparece>

          {r.estado === 'por_iniciar' ? (
            <Aparece indice={2}>
              <Aviso
                titulo={datos.participantes.length < 2 ? 'Suma a los participantes' : 'Genera el calendario de turnos'}
                mensaje={datos.participantes.length < 2 ? 'Se necesitan al menos 2 personas para empezar.' : 'Elige el orden de la lista o haz el sorteo delante del grupo.'}
                imagen={datos.participantes.length < 2 ? imagenes.vacios.participantes : imagenes.ilustraciones.calendario}
                accion={datos.participantes.length < 2 ? 'Sumar participantes' : 'Generar calendario'}
                iconoAccion={datos.participantes.length < 2 ? 'person-add-outline' : 'shuffle'}
                onAccion={() => router.push(datos.participantes.length < 2 ? `/participantes/${grupoId}` : `/calendario/${grupoId}`)}
              />
            </Aparece>
          ) : null}

          {actual && rondaEnCurso ? (
            <Aparece indice={2} style={{ gap: espacios.m }}>
              <TituloSeccion titulo={`Ronda ${actual.numero} en curso`} subtitulo={`${fechaMedia(actual.fecha)} · ${cuando(actual.fecha, hoy)}`} />
              <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
                <View style={estilos.fila}>
                  <Avatar nombre={nombre(actual.beneficiarioId)} tamano={52} resaltado />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.etiqueta}>Recibe el pozo</Text>
                    <Text style={estilos.beneficiario} numberOfLines={1}>
                      {nombre(actual.beneficiarioId)}
                    </Text>
                  </View>
                  <Image source={imagenes.ilustraciones.pozo} style={estilos.pozoImagen} resizeMode="contain" accessibilityIgnoresInvertColors />
                </View>
                <Progreso valor={r.pozo ? r.recaudadoActual / r.pozo : 0} />
                <View style={estilos.filaEntre}>
                  <Text style={estilos.etiqueta}>
                    Pagaron {r.pagaronActual} de {datos.participantes.length}
                  </Text>
                  <Text style={estilos.montoRonda}>
                    {formatearMonto(r.recaudadoActual)} / {formatearMonto(r.pozo)}
                  </Text>
                </View>
                <BotonDegradado texto="Registrar aportes" icono="cash-outline" onPress={() => router.push(`/ronda/${actual.id}`)} />
              </Hoja>
            </Aparece>
          ) : null}

          {datos.deudas.length ? (
            <Aparece indice={3} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Con aportes atrasados" subtitulo="Rondas vencidas sin pagar" />
              <Hoja relleno={espacios.m}>
                {datos.deudas.map((d, i) => {
                  const p = datos.participantes.find((x) => x.id === d.participanteId);
                  return (
                    <View key={d.participanteId}>
                      {i > 0 ? <Separador /> : null}
                      <OpcionHoja
                        icono="alert-circle"
                        texto={d.nombre}
                        detalle={`Debe ${d.rondas.length === 1 ? 'la ronda' : 'las rondas'} ${d.rondas.join(', ')} · ${formatearMonto(d.monto)}`}
                        onPress={() =>
                          opciones(d.nombre, [
                            { icono: 'logo-whatsapp', texto: 'Recordar por WhatsApp', detalle: p?.telefono ? `Al ${p.telefono}` : 'Sin teléfono: eliges el chat', onPress: () => void abrirWhatsapp(p?.telefono, textoRecordatorio({ nombre: d.nombre, grupo: g.nombre, rondas: d.rondas, monto: d.monto })) },
                            { icono: 'cash-outline', texto: `Cobrar la ronda ${d.rondas[0]}`, onPress: () => router.push(`/ronda/${datos.rondas.find((x) => x.numero === d.rondas[0])?.id}`) },
                            { icono: 'person-outline', texto: 'Ver ficha y puntualidad', onPress: () => router.push(`/participante/${d.participanteId}`) },
                          ])
                        }
                      />
                    </View>
                  );
                })}
              </Hoja>
            </Aparece>
          ) : null}

          {r.rondas ? (
            <Aparece indice={4} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Rondas" subtitulo="Fecha límite y quién recibe" accion="Calendario" onAccion={() => router.push(`/calendario/${grupoId}`)} />
              <Hoja relleno={espacios.m}>
                {datos.rondas.map((x, i) => {
                  const pagos = datos.aportes.filter((a) => a.ronda_id === x.id).length;
                  const enCurso = x.id === actual?.id;
                  return (
                    <View key={x.id}>
                      {i > 0 ? <Separador /> : null}
                      <OpcionHoja
                        icono={x.entregada_en ? 'checkmark-done' : enCurso ? 'time' : 'calendar-outline'}
                        texto={`Ronda ${x.numero} · ${nombre(x.beneficiario_id)}`}
                        detalle={`${fechaMedia(x.fecha)} · ${pagos} de ${datos.participantes.length} aportes`}
                        derecha={<Insignia texto={x.entregada_en ? 'Entregada' : enCurso ? 'En curso' : 'Pendiente'} tono={x.entregada_en ? 'exito' : enCurso ? 'marca' : 'neutro'} />}
                        onPress={() => router.push(`/ronda/${x.id}`)}
                      />
                    </View>
                  );
                })}
              </Hoja>
            </Aparece>
          ) : null}

          <Aparece indice={5} style={{ gap: espacios.m }}>
            <BotonDegradado texto="Compartir resumen por WhatsApp" icono="logo-whatsapp" variante="contorno" onPress={compartirResumen} />
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  filaEntre: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacios.s },
  etiqueta: { fontSize: 13, color: neutros.gris },
  etiquetaFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacios.s },
  pozo: { fontSize: 34, fontFamily: fuentes.extra, color: colores.secundario, letterSpacing: -0.5 },
  descripcion: { fontSize: 14, color: neutros.tinta, lineHeight: 20 },
  chips: { flexDirection: 'row', gap: espacios.s },
  accesos: { flexDirection: 'row', gap: espacios.m },
  beneficiario: { fontSize: 19, fontFamily: fuentes.extra, color: neutros.tinta },
  pozoImagen: { width: 84, height: 56 },
  montoRonda: { fontSize: 14, fontFamily: fuentes.extra, color: colores.secundario },
});
