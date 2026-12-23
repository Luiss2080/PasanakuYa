import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Campo, Cargando, EncabezadoApp, Hoja, HojaApp, Insignia, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { aceptacionesGrupo, aceptarReglas, cargarGrupo, guardarReglas, reglaVigente } from '../../src/db/consultas';
import { abrirWhatsapp } from '../../src/lib/compartir';
import { fechaMedia } from '../../src/lib/fechas';
import { MENSAJES, necesitaAceptar, REGLAS_SUGERIDAS, validarReglas } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../../src/ui/tokens';

/** Reglas del grupo (HU-01): texto con versión y quién aceptó; si cambian, se vuelve a pedir aceptación (RP-01). */
export default function Reglas() {
  const db = useSQLiteContext();
  const { grupoId } = useLocalSearchParams<{ grupoId: string }>();
  const gid = Number(grupoId);
  const { avisar, confirmar, opciones } = useDialogos();
  const { datos, error, recargar } = useCarga(async () => {
    const d = await cargarGrupo(db, gid);
    if (!d) return null;
    return { grupo: d.grupo, participantes: d.participantes, regla: await reglaVigente(db, gid), aceptaciones: await aceptacionesGrupo(db, gid) };
  });
  const [texto, setTexto] = useState<string | null>(null);
  const [errorTexto, setErrorTexto] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Reglas" onAtras={() => router.back()} />}>
        <Aviso titulo="Este pasanaku ya no existe" imagen={imagenes.vacios.busqueda} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  const version = datos?.regla?.version ?? null;
  const pendientes = datos?.aceptaciones.filter((a) => necesitaAceptar(version, a.version)) ?? [];

  async function guardar() {
    if (texto == null) return;
    const e = validarReglas(texto);
    setErrorTexto(e);
    if (e) return;
    setGuardando(true);
    try {
      const r = await guardarReglas(db, gid, texto);
      setTexto(null);
      await recargar();
      void avisar(
        r.nueva
          ? { titulo: `Reglas guardadas (versión ${r.version})`, mensaje: `${MENSAJES.RP01} Las ${datos?.participantes.length ?? 0} personas tienen que aceptarlas.`, tipo: 'exito' }
          : { titulo: 'Sin cambios', mensaje: 'El texto es el mismo: no hace falta volver a pedir aceptación.', tipo: 'info' },
      );
    } catch {
      setErrorTexto('No se pudo guardar. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function marcar(participanteId: number, nombre: string) {
    if (!datos?.regla) return;
    const ok = await confirmar({ titulo: 'Registrar aceptación', mensaje: `¿${nombre} leyó y aceptó las reglas (versión ${datos.regla.version})? Queda la fecha de hoy.`, icono: 'checkmark-done', textoAceptar: 'Aceptó' });
    if (!ok) return;
    await aceptarReglas(db, participanteId, datos.regla.id);
    await recargar();
  }

  function pedir(participanteId: number, nombre: string) {
    const p = datos?.participantes.find((x) => x.id === participanteId);
    if (!datos?.regla) return;
    opciones(nombre, [
      { icono: 'checkmark-done', texto: 'Marcar como aceptada', detalle: 'Si te lo confirmó en persona', onPress: () => void marcar(participanteId, nombre) },
      {
        icono: 'logo-whatsapp',
        texto: 'Pedir por WhatsApp',
        detalle: p?.telefono ?? 'Sin celular: eliges el chat',
        onPress: () => void abrirWhatsapp(p?.telefono, `Hola ${nombre.split(' ')[0]} 👋, estas son las reglas del pasanaku «${datos.grupo.nombre}» (versión ${datos.regla!.version}):\n\n${datos.regla!.texto}\n\n¿Las aceptas? Responde «Acepto».`),
      },
    ]);
  }

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo="Reglas del grupo"
          subtitulo={datos?.grupo.nombre}
          onAtras={() => router.back()}
          acciones={datos?.regla ? <BotonRedondo icono="create-outline" etiqueta="Editar reglas" onPress={() => { setErrorTexto(null); setTexto(datos.regla!.texto); }} /> : undefined}
        />
      }
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : !datos.regla ? (
        <Aviso titulo="Todavía no hay reglas" mensaje="Escribe cuándo se paga, dónde se entrega el pozo y qué pasa si alguien se atrasa. Así nadie dice que no sabía." imagen={imagenes.ilustraciones.reglas} accion="Escribir reglas" iconoAccion="create-outline" onAccion={() => { setErrorTexto(null); setTexto(REGLAS_SUGERIDAS); }} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View style={estilos.fila}>
                <Image source={imagenes.ilustraciones.reglas} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
                <View style={{ flex: 1, gap: 4 }}>
                  <Insignia texto={`Versión ${datos.regla.version}`} icono="document-text" />
                  <Text style={estilos.detalle}>Desde el {fechaMedia(datos.regla.creado_en.slice(0, 10))}</Text>
                  <Text style={estilos.detalle}>
                    {datos.participantes.length - pendientes.length} de {datos.participantes.length} aceptaron
                  </Text>
                </View>
              </View>
              <View style={estilos.texto}>
                {datos.regla.texto.split('\n').filter(Boolean).map((linea, i) => (
                  <View key={i} style={estilos.linea}>
                    <View style={estilos.punto} />
                    <Text style={estilos.lineaTexto}>{linea.replace(/^[-•]\s*/, '')}</Text>
                  </View>
                ))}
              </View>
              <Text style={estilos.nota}>{MENSAJES.RP01}</Text>
            </Hoja>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Aceptación" subtitulo={pendientes.length ? `Faltan ${pendientes.length}: toca para registrar o pedir` : 'Todos aceptaron la versión vigente'} />
            {datos.aceptaciones.length === 0 ? (
              <Aviso titulo="Sin participantes" imagen={imagenes.vacios.participantes} />
            ) : (
              <Hoja relleno={espacios.m}>
                {datos.aceptaciones.map((a, i) => {
                  const falta = necesitaAceptar(version, a.version);
                  return (
                    <View key={a.participanteId}>
                      {i > 0 ? <Separador /> : null}
                      <Pulsa disabled={!falta} onPress={() => pedir(a.participanteId, a.nombre)} accessibilityLabel={`${a.nombre}, ${falta ? 'falta aceptar' : 'aceptó'}`} style={estilos.persona}>
                        <Avatar nombre={a.nombre} tamano={40} />
                        <View style={{ flex: 1 }}>
                          <Text style={estilos.nombre}>{a.nombre}</Text>
                          <Text style={estilos.detalle}>
                            {a.version == null ? 'Todavía no aceptó' : falta ? `Aceptó la versión ${a.version}: falta la nueva` : `Aceptó el ${fechaMedia(a.fecha!.slice(0, 10))}`}
                          </Text>
                        </View>
                        <Insignia texto={falta ? 'Pendiente' : 'Aceptó'} tono={falta ? 'aviso' : 'exito'} icono={falta ? 'time' : 'checkmark-circle'} />
                      </Pulsa>
                    </View>
                  );
                })}
              </Hoja>
            )}
          </Aparece>
        </>
      )}

      <HojaApp visible={texto != null} titulo={datos?.regla ? 'Editar reglas' : 'Escribir reglas'} subtitulo={datos?.regla ? 'Si cambias el texto, se crea una versión nueva' : 'Una regla por línea'} onCerrar={() => setTexto(null)}>
        {texto != null ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.l }}>
            <Campo etiqueta="Reglas" icono="document-text" value={texto} onChangeText={setTexto} error={errorTexto} multiline />
            <BotonDegradado texto="Guardar reglas" icono="checkmark-circle-outline" onPress={guardar} cargando={guardando} />
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  ilustracion: { width: 110, height: 76 },
  detalle: { fontSize: 12.5, color: neutros.gris },
  texto: { backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, padding: espacios.l, gap: espacios.s },
  linea: { flexDirection: 'row', gap: espacios.s, alignItems: 'flex-start' },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: colores.primario, marginTop: 7 },
  lineaTexto: { flex: 1, fontSize: 14.5, color: neutros.tinta, lineHeight: 21 },
  nota: { fontSize: 12.5, color: neutros.gris },
  persona: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, minHeight: 58 },
  nombre: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
});
