import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import {
  Aparece,
  Aviso,
  BotonDegradado,
  BotonRedondo,
  Campo,
  Cargando,
  Chips,
  EncabezadoApp,
  Hoja,
  HojaApp,
  Insignia,
  Pantalla,
  Pulsa,
  Rejilla,
  useDialogos,
} from '../src/components/ui';
import { useCarga, volver } from '../src/components/useCarga';
import { misPasanakus } from '../src/db/consultas';
import {
  borrarReclamo,
  cambiarEstadoReclamo,
  crearReclamo,
  reclamosDeOrganizador,
  reclamosDeParticipante,
  type Reclamo,
} from '../src/db/extras';
import {
  DETALLE_MAX,
  ESTADOS_RECLAMO,
  TEMAS_RECLAMO,
  textoTema,
  validarReclamo,
  type EstadoReclamo,
} from '../src/lib/ayuda';
import { abrirWhatsapp } from '../src/lib/compartir';
import { cuando, fechaMedia } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios, sombra } from '../src/ui/tokens';

type Filtro = 'todos' | EstadoReclamo;
const PASOS: EstadoReclamo[] = ['abierto', 'en_revision', 'resuelto'];

/** Línea de seguimiento: Enviado → En revisión → Resuelto. */
function Seguimiento({ estado }: { estado: EstadoReclamo }) {
  const paso = ESTADOS_RECLAMO[estado].paso;
  return (
    <View
      style={estilos.pasos}
      accessible
      accessibilityLabel={`Estado: ${ESTADOS_RECLAMO[estado].texto}`}
    >
      {PASOS.map((e, i) => {
        const hecho = ESTADOS_RECLAMO[e].paso <= paso;
        return (
          <View key={e} style={estilos.paso}>
            {/* Cada paso dibuja su mitad de línea a cada lado, detrás de su propio círculo. */}
            {i > 0 ? (
              <View style={[estilos.linea, { left: 0 }, hecho && estilos.lineaHecha]} />
            ) : null}
            {i < PASOS.length - 1 ? (
              <View
                style={[
                  estilos.linea,
                  { left: '50%' },
                  ESTADOS_RECLAMO[PASOS[i + 1]].paso <= paso && estilos.lineaHecha,
                ]}
              />
            ) : null}
            <View style={[estilos.circulo, hecho && estilos.circuloHecho]}>
              <Ionicons
                name={
                  hecho ? 'checkmark' : (ESTADOS_RECLAMO[e].icono as keyof typeof Ionicons.glyphMap)
                }
                size={14}
                color={hecho ? colores.blanco : neutros.gris}
              />
            </View>
            <Text style={[estilos.pasoTexto, hecho && { color: colores.secundario }]}>
              {ESTADOS_RECLAMO[e].texto}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Reclamos: el participante le escribe al organizador y sigue el estado; el organizador los revisa y responde. */
export default function Reclamos() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { toast, confirmar, opciones } = useDialogos();
  const organizador = usuario?.rol === 'organizador';
  const uid = usuario?.id ?? 0;
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => ({
    reclamos: organizador
      ? await reclamosDeOrganizador(db, uid)
      : await reclamosDeParticipante(db, uid),
    pasanakus: organizador
      ? []
      : (await misPasanakus(db, uid)).map((m) => ({
          id: m.participanteId,
          nombre: m.datos.grupo.nombre,
        })),
  }));
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [form, setForm] = useState<{
    participanteId: number | null;
    tema: string;
    detalle: string;
  } | null>(null);
  const [errores, setErrores] = useState<ReturnType<typeof validarReclamo>>({});
  const [enviando, setEnviando] = useState(false);
  const [atender, setAtender] = useState<{
    reclamo: Reclamo;
    respuesta: string;
    error?: string;
  } | null>(null);
  const hoy = hoyISO();

  const lista = (datos?.reclamos ?? []).filter((r) => filtro === 'todos' || r.estado === filtro);
  const contar = (e: EstadoReclamo) => (datos?.reclamos ?? []).filter((r) => r.estado === e).length;

  function nuevo() {
    setErrores({});
    setForm({
      participanteId: datos?.pasanakus.length === 1 ? datos.pasanakus[0].id : null,
      tema: '',
      detalle: '',
    });
  }

  async function enviar() {
    if (!form) return;
    const e = validarReclamo(form);
    setErrores(e);
    if (Object.keys(e).length) return;
    setEnviando(true);
    try {
      await crearReclamo(db, uid, form);
      setForm(null);
      toast({ texto: 'Reclamo enviado al organizador', icono: 'paper-plane' });
      void recargar();
    } catch (err) {
      setErrores({ detalle: err instanceof Error ? err.message : 'No se pudo enviar' });
    } finally {
      setEnviando(false);
    }
  }

  async function avanzar(r: Reclamo, nuevoEstado: EstadoReclamo, respuesta = '') {
    try {
      await cambiarEstadoReclamo(db, uid, r.id, nuevoEstado, respuesta);
      setAtender(null);
      toast({
        texto: nuevoEstado === 'resuelto' ? 'Reclamo resuelto y respondido' : 'Marcado en revisión',
        icono: 'checkmark-circle',
      });
      void recargar();
    } catch (err) {
      setAtender((a) =>
        a ? { ...a, error: err instanceof Error ? err.message : 'No se pudo guardar' } : a,
      );
    }
  }

  function menu(r: Reclamo) {
    if (organizador) {
      setAtender({ reclamo: r, respuesta: r.respuesta ?? '' });
      return;
    }
    opciones(textoTema(r.tema), [
      ...(r.estado === 'abierto'
        ? [
            {
              icono: 'trash' as const,
              texto: 'Retirar el reclamo',
              detalle: 'Todavía no se revisó',
              peligro: true,
              onPress: async () => {
                if (
                  await confirmar({
                    titulo: '¿Retirar el reclamo?',
                    mensaje: 'El organizador ya no lo va a ver.',
                    icono: 'trash-outline',
                    textoAceptar: 'Retirar',
                    peligro: true,
                  })
                ) {
                  await borrarReclamo(db, uid, r.id);
                  toast({ texto: 'Reclamo retirado', icono: 'trash' });
                  void recargar();
                }
              },
            },
          ]
        : [
            {
              icono: 'information-circle' as const,
              texto: ESTADOS_RECLAMO[r.estado].texto,
              detalle: 'Ya no se puede retirar',
            },
          ]),
    ]);
  }

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo={organizador ? 'Reclamos' : 'Mis reclamos'}
          subtitulo={
            datos
              ? organizador
                ? `${contar('abierto')} sin revisar`
                : 'Sigue el estado de cada uno'
              : 'Cargando…'
          }
          onAtras={volver(router)}
          acciones={
            !organizador ? (
              <BotonRedondo icono="add" etiqueta="Nuevo reclamo" onPress={nuevo} />
            ) : undefined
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
      {datos?.reclamos.length ? (
        <Aparece>
          <Hoja>
            <Chips<Filtro>
              etiqueta="Filtrar por estado"
              valor={filtro}
              onCambiar={setFiltro}
              opciones={[
                { valor: 'todos', texto: 'Todos', contador: datos.reclamos.length },
                ...PASOS.map((e) => ({
                  valor: e,
                  texto: ESTADOS_RECLAMO[e].texto,
                  contador: contar(e),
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
        <Cargando filas={3} />
      ) : !lista.length ? (
        <Aviso
          titulo={
            datos.reclamos.length
              ? 'Nada con ese estado'
              : organizador
                ? 'Sin reclamos'
                : 'No mandaste reclamos'
          }
          mensaje={
            organizador
              ? 'Cuando un participante reclame un pago, el monto o su turno, lo vas a ver acá.'
              : '¿Un pago no figura o el monto está mal? Cuéntaselo al organizador.'
          }
          imagen={imagenes.vacios.ayuda}
          accion={!organizador && datos.pasanakus.length ? 'Nuevo reclamo' : undefined}
          iconoAccion="add-circle-outline"
          onAccion={nuevo}
        />
      ) : (
        <Rejilla>
          {lista.map((r, i) => {
            const e = ESTADOS_RECLAMO[r.estado];
            return (
              <Aparece key={r.id} indice={i + 1}>
                <Pulsa
                  onPress={() => menu(r)}
                  accessibilityLabel={`${textoTema(r.tema)}, ${r.grupo}, ${e.texto}`}
                  style={estilos.tarjeta}
                >
                  <View style={estilos.cabeza}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={estilos.titulo}>{textoTema(r.tema)}</Text>
                      <Text style={estilos.gris}>
                        {organizador ? `${r.autor} · ` : ''}
                        {r.grupo} · {cuando(r.creado_en.slice(0, 10), hoy)}
                      </Text>
                    </View>
                    <Insignia
                      texto={e.texto}
                      tono={e.tono}
                      icono={e.icono as keyof typeof Ionicons.glyphMap}
                    />
                  </View>
                  <Text style={estilos.detalle}>{r.detalle}</Text>
                  <Seguimiento estado={r.estado} />
                  {r.respuesta ? (
                    <View style={estilos.respuesta}>
                      <Ionicons name="chatbubble-ellipses" size={16} color={colores.secundario} />
                      <Text style={estilos.respuestaTexto}>
                        <Text style={{ fontFamily: fuentes.extra }}>Respuesta: </Text>
                        {r.respuesta}
                      </Text>
                    </View>
                  ) : null}
                  {organizador && r.estado !== 'resuelto' ? (
                    <Text style={estilos.accion}>Toca para atenderlo →</Text>
                  ) : null}
                </Pulsa>
              </Aparece>
            );
          })}
        </Rejilla>
      )}

      <HojaApp
        visible={!!form}
        titulo="Nuevo reclamo"
        subtitulo="Le llega al organizador del pasanaku"
        onCerrar={() => setForm(null)}
      >
        {form ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <View style={{ gap: espacios.s }}>
              <Text style={estilos.etiqueta}>Pasanaku</Text>
              <Chips
                etiqueta="Pasanaku"
                valor={form.participanteId}
                onCambiar={(v) => setForm({ ...form, participanteId: v })}
                opciones={(datos?.pasanakus ?? []).map((p) => ({ valor: p.id, texto: p.nombre }))}
              />
              {errores.pasanaku ? <Text style={estilos.error}>{errores.pasanaku}</Text> : null}
            </View>
            <View style={{ gap: espacios.s }}>
              <Text style={estilos.etiqueta}>Tema</Text>
              <Chips
                etiqueta="Tema"
                valor={form.tema || null}
                onCambiar={(v) => setForm({ ...form, tema: v })}
                opciones={TEMAS_RECLAMO.map((t) => ({
                  valor: t.valor,
                  texto: t.texto,
                  icono: t.icono as keyof typeof Ionicons.glyphMap,
                }))}
              />
              {errores.tema ? <Text style={estilos.error}>{errores.tema}</Text> : null}
            </View>
            <Campo
              etiqueta="¿Qué pasó?"
              icono="create"
              placeholder="Por ejemplo: pagué el lunes en efectivo y no figura"
              value={form.detalle}
              onChangeText={(t) => setForm({ ...form, detalle: t })}
              error={errores.detalle}
              multiline
              maxLength={DETALLE_MAX}
              ayuda={`${form.detalle.trim().length}/${DETALLE_MAX}`}
            />
            <BotonDegradado
              texto="Enviar reclamo"
              icono="paper-plane"
              onPress={enviar}
              cargando={enviando}
            />
          </View>
        ) : null}
      </HojaApp>

      <HojaApp
        visible={!!atender}
        titulo={atender ? textoTema(atender.reclamo.tema) : ''}
        subtitulo={
          atender
            ? `${atender.reclamo.autor} · ${atender.reclamo.grupo} · ${fechaMedia(atender.reclamo.creado_en.slice(0, 10))}`
            : ''
        }
        onCerrar={() => setAtender(null)}
      >
        {atender ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Text style={estilos.detalle}>«{atender.reclamo.detalle}»</Text>
            <Seguimiento estado={atender.reclamo.estado} />
            {atender.reclamo.estado !== 'resuelto' ? (
              <>
                {atender.reclamo.estado === 'abierto' ? (
                  <BotonDegradado
                    texto="Marcar en revisión"
                    icono="eye"
                    variante="contorno"
                    onPress={() => void avanzar(atender.reclamo, 'en_revision')}
                  />
                ) : null}
                <Campo
                  etiqueta="Respuesta para el participante"
                  icono="chatbubble-ellipses"
                  placeholder="Por ejemplo: ya lo registré, revisa tus pagos"
                  value={atender.respuesta}
                  onChangeText={(t) => setAtender({ ...atender, respuesta: t, error: undefined })}
                  error={atender.error}
                  multiline
                  maxLength={300}
                />
                <BotonDegradado
                  texto="Resolver y responder"
                  icono="checkmark-circle"
                  onPress={() => void avanzar(atender.reclamo, 'resuelto', atender.respuesta)}
                />
              </>
            ) : null}
            {atender.reclamo.telefono ? (
              <BotonDegradado
                texto="Escribirle por WhatsApp"
                icono="logo-whatsapp"
                variante="contorno"
                onPress={() =>
                  void abrirWhatsapp(
                    atender.reclamo.telefono,
                    `Hola ${atender.reclamo.autor.split(' ')[0]}, sobre tu reclamo en ${atender.reclamo.grupo} («${textoTema(atender.reclamo.tema)}»): `,
                  )
                }
              />
            ) : null}
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: neutros.blanco,
    borderRadius: radios.tarjeta,
    padding: espacios.l,
    gap: espacios.m,
    ...sombra,
  },
  cabeza: { flexDirection: 'row', alignItems: 'flex-start', gap: espacios.m },
  titulo: { fontSize: 16, fontFamily: fuentes.extra, color: neutros.tinta },
  gris: { fontSize: 13, color: neutros.gris },
  detalle: { fontSize: 14.5, color: neutros.tinta, lineHeight: 20 },
  pasos: { flexDirection: 'row', alignItems: 'flex-start' },
  paso: { flex: 1, alignItems: 'center', gap: 4 },
  linea: {
    position: 'absolute',
    top: 11.5,
    width: '50%',
    height: 3,
    backgroundColor: neutros.linea,
  },
  lineaHecha: { backgroundColor: colores.secundario },
  circulo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: neutros.fondoClaro,
    borderWidth: 2,
    borderColor: neutros.linea,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloHecho: { backgroundColor: colores.secundario, borderColor: colores.secundario },
  pasoTexto: { fontSize: 12, fontFamily: fuentes.negrita, color: neutros.gris },
  respuesta: {
    flexDirection: 'row',
    gap: espacios.s,
    backgroundColor: colores.crema,
    borderRadius: radios.campo,
    padding: espacios.m,
  },
  respuestaTexto: { flex: 1, fontSize: 14, color: neutros.tinta, lineHeight: 19 },
  accion: { fontSize: 13.5, fontFamily: fuentes.extra, color: colores.secundario },
  etiqueta: { fontSize: 14, fontFamily: fuentes.extra, color: neutros.tinta },
  error: { fontSize: 13, color: colores.peligro },
});
