import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Campo, Cargando, EncabezadoApp, FilaDato, Hoja, HojaApp, Insignia, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { darAcceso, fichaParticipante, nuevoEnlace, quitarAcceso } from '../../src/db/consultas';
import { abrirWhatsapp, enlaceConsulta } from '../../src/lib/compartir';
import { fechaMedia } from '../../src/lib/fechas';
import { formatearMonto, hoyISO } from '../../src/lib/format';
import { enlaceVigente, ESTADOS_APORTE, MENSAJES, textoRecordatorio, venceEnlace } from '../../src/lib/pasanaku';
import { CLAVE_MIN } from '../../src/lib/roles';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../../src/ui/tokens';

/** Ficha del participante (HU-04): puntualidad, historial, deuda, turno, acceso y enlace de consulta. */
export default function FichaParticipante() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = Number(id);
  const { avisar, confirmar } = useDialogos();
  const { datos, error, recargar } = useCarga(() => fichaParticipante(db, pid));
  const [acceso, setAcceso] = useState<{ usuario: string; clave: string } | null>(null);
  const [erroresAcceso, setErroresAcceso] = useState<{ usuario?: string; clave?: string }>({});
  const [guardando, setGuardando] = useState(false);

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Participante" onAtras={() => router.back()} />}>
        <Aviso titulo="Esta persona ya no está en el grupo" imagen={imagenes.vacios.participantes} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  const p = datos?.participante;
  const grupo = datos?.datos.grupo;

  async function guardarAcceso() {
    if (!acceso) return;
    setGuardando(true);
    const r = await darAcceso(db, pid, acceso);
    setGuardando(false);
    if (!r.ok) {
      setErroresAcceso({ [r.campo]: r.error });
      return;
    }
    setAcceso(null);
    await recargar();
    void avisar({
      titulo: r.vinculado ? 'Cuenta vinculada' : 'Acceso creado',
      mensaje: r.vinculado ? 'La persona ya tenía cuenta de participante: ahora también ve este pasanaku.' : `Pásale su usuario «${acceso.usuario}» y la contraseña. Entra como participante y ve todo en solo lectura.`,
      tipo: 'exito',
    });
  }

  async function sacarAcceso() {
    if (await confirmar({ titulo: 'Quitar acceso', mensaje: 'La persona ya no va a ver este pasanaku desde su cuenta. Su historial no se borra.', icono: 'key-outline', textoAceptar: 'Quitar', peligro: true })) {
      await quitarAcceso(db, pid);
      await recargar();
    }
  }

  async function renovarEnlace() {
    if (!(await confirmar({ titulo: 'Generar enlace nuevo', mensaje: 'El enlace anterior deja de funcionar. Vas a tener que mandar el nuevo.', icono: 'link-outline', textoAceptar: 'Generar' }))) return;
    await nuevoEnlace(db, pid);
    await recargar();
  }

  async function compartirEnlace() {
    if (!p || !grupo) return;
    const token = p.token ?? (await nuevoEnlace(db, pid));
    await abrirWhatsapp(p.telefono, `Hola ${p.nombre.split(' ')[0]}, este es tu enlace para ver el pasanaku «${grupo.nombre}»: tu turno, tus aportes y el calendario (solo lectura).\n${enlaceConsulta(token)}`);
    await recargar();
  }

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo={p?.nombre ?? 'Participante'}
          subtitulo={grupo?.nombre}
          onAtras={() => router.back()}
          acciones={p?.telefono ? <BotonRedondo icono="logo-whatsapp" etiqueta="Escribir por WhatsApp" onPress={() => void abrirWhatsapp(p.telefono, `Hola ${p.nombre.split(' ')[0]}`)} /> : undefined}
        />
      }
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos || !p || !grupo ? (
        <Cargando filas={4} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View style={estilos.fila}>
                <Avatar nombre={p.nombre} tamano={60} />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.etiqueta}>Puntualidad</Text>
                  <Text style={estilos.grande}>{datos.puntualidad.porcentaje == null ? '—' : `${datos.puntualidad.porcentaje} %`}</Text>
                </View>
                <Insignia texto={datos.puntualidad.calificacion} tono={datos.puntualidad.tono} icono="ribbon" />
              </View>
              <View style={estilos.conteos}>
                <Conteo valor={datos.puntualidad.aTiempo} texto="A tiempo" color={colores.exito} />
                <Conteo valor={datos.puntualidad.atrasados} texto="Tarde" color={colores.aviso} />
                <Conteo valor={datos.puntualidad.vencidos} texto="Debe" color={colores.peligro} />
                <Conteo valor={datos.puntualidad.pendientes} texto="Por venir" color={neutros.gris} />
              </View>
              <Text style={estilos.nota}>{MENSAJES.RP04}</Text>
            </Hoja>
          </Aparece>

          <Aparece indice={1}>
            <Hoja>
              <TituloSeccion titulo="Datos" />
              <FilaDato etiqueta="Turno para cobrar" valor={datos.turnos.length ? `Ronda ${datos.turnos.join(' y ')}` : 'Sin calendario'} />
              <FilaDato etiqueta="Cupos" valor={String(p.cupos)} />
              <FilaDato etiqueta="Cuota por ronda" valor={formatearMonto(datos.cuota)} />
              <FilaDato etiqueta="Debe" valor={formatearMonto(datos.deuda)} color={datos.deuda > 0 ? colores.peligro : colores.exito} />
              <FilaDato etiqueta="Celular" valor={p.telefono ?? 'Sin celular'} separador={!!p.nota} />
              {p.nota ? <FilaDato etiqueta="Nota" valor={p.nota} separador={false} /> : null}
              {datos.deuda > 0 ? (
                <BotonDegradado
                  texto="Recordar por WhatsApp"
                  icono="logo-whatsapp"
                  style={{ marginTop: espacios.m }}
                  onPress={() => void abrirWhatsapp(p.telefono, textoRecordatorio({ nombre: p.nombre, grupo: grupo.nombre, rondas: datos.historial.filter((h) => h.estado === 'vencido').map((h) => h.numero), monto: datos.deuda }))}
                />
              ) : null}
            </Hoja>
          </Aparece>

          <Aparece indice={2} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Historial de aportes" subtitulo="Toca un aporte para ver su comprobante" />
            {datos.historial.length === 0 ? (
              <Aviso titulo="Todavía no hay rondas" mensaje="Cuando se genere el calendario vas a ver acá cada aporte." imagen={imagenes.vacios.aportes} />
            ) : (
              <Hoja relleno={espacios.m}>
                {datos.historial.map((h, i) => {
                  const e = ESTADOS_APORTE[h.estado];
                  return (
                    <View key={h.rondaId}>
                      {i > 0 ? <Separador /> : null}
                      <OpcionHoja
                        icono={h.esBeneficiario ? 'gift' : h.aporteId ? 'receipt-outline' : 'time-outline'}
                        texto={`Ronda ${h.numero}${h.esBeneficiario ? ' · cobra' : ''}`}
                        detalle={h.fechaPago ? `Límite ${fechaMedia(h.fechaLimite)} · pagó ${fechaMedia(h.fechaPago)}` : `Límite ${fechaMedia(h.fechaLimite)}`}
                        derecha={<Insignia texto={e.texto} tono={e.tono} />}
                        onPress={() => router.push(h.aporteId ? `/comprobante/${h.aporteId}` : `/ronda/${h.rondaId}`)}
                      />
                    </View>
                  );
                })}
              </Hoja>
            )}
          </Aparece>

          {datos.otros.length ? (
            <Aparece indice={3} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="En otros pasanakus" subtitulo="Para decidir si aceptarla en otra vuelta" />
              <Hoja relleno={espacios.m}>
                {datos.otros.map((o, i) => (
                  <View key={o.participanteId}>
                    {i > 0 ? <Separador /> : null}
                    <OpcionHoja
                      icono="albums"
                      texto={o.grupo}
                      detalle={o.puntualidad.porcentaje == null ? 'Sin historial' : `${o.puntualidad.porcentaje} % a tiempo · ${o.puntualidad.atrasados} tarde · ${o.puntualidad.vencidos} sin pagar`}
                      derecha={<Insignia texto={o.puntualidad.calificacion} tono={o.puntualidad.tono} />}
                      onPress={() => router.push(`/participante/${o.participanteId}`)}
                    />
                  </View>
                ))}
              </Hoja>
            </Aparece>
          ) : null}

          <Aparece indice={4}>
            <Hoja style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Acceso a la app" subtitulo="Ve su turno, sus aportes y acepta las reglas, sin editar" />
              {datos.acceso ? (
                <>
                  <OpcionHoja icono="key" texto={`Usuario: ${datos.acceso}`} detalle="Entra como participante" derecha={<Insignia texto="Activo" tono="exito" />} />
                  <BotonDegradado texto="Quitar acceso" icono="close-circle-outline" variante="contorno" onPress={sacarAcceso} />
                </>
              ) : (
                <BotonDegradado
                  texto="Dar acceso"
                  icono="key-outline"
                  onPress={() => {
                    setErroresAcceso({});
                    setAcceso({ usuario: p.nombre.split(' ')[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''), clave: '' });
                  }}
                />
              )}
            </Hoja>
          </Aparece>

          <Aparece indice={5}>
            <Hoja style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Enlace de consulta" subtitulo={MENSAJES.RP05} />
              {p.token ? (
                <>
                  <View style={estilos.enlace}>
                    <Text style={estilos.enlaceTexto} selectable numberOfLines={1}>
                      {enlaceConsulta(p.token)}
                    </Text>
                  </View>
                  {p.token_creado ? (
                    <Text style={estilos.nota}>
                      {enlaceVigente(p.token_creado, hoyISO()) ? `Vence el ${fechaMedia(venceEnlace(p.token_creado))}.` : 'Venció: genera uno nuevo y mándalo otra vez.'}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text style={estilos.nota}>Todavía no tiene enlace.</Text>
              )}
              <BotonDegradado texto="Mandar enlace por WhatsApp" icono="logo-whatsapp" onPress={compartirEnlace} />
              {p.token ? (
                <View style={estilos.botones}>
                  <BotonDegradado texto="Ver como miembro" icono="eye-outline" variante="contorno" style={{ flex: 1 }} onPress={() => router.push(`/consulta/${p.token}`)} />
                  <BotonDegradado texto="Nuevo" icono="refresh" variante="contorno" style={{ flex: 0.6 }} onPress={renovarEnlace} />
                </View>
              ) : null}
            </Hoja>
          </Aparece>
        </>
      )}

      <HojaApp visible={!!acceso} titulo="Dar acceso" subtitulo={p ? `${p.nombre} entra como participante` : undefined} onCerrar={() => setAcceso(null)}>
        {acceso ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.l }}>
            <Campo etiqueta="Usuario" icono="at" value={acceso.usuario} onChangeText={(t) => setAcceso({ ...acceso, usuario: t })} error={erroresAcceso.usuario} autoCapitalize="none" ayuda="Si ya tiene cuenta de participante, se vincula sin cambiar su contraseña" />
            <Campo etiqueta="Contraseña" icono="lock-closed" placeholder={`Al menos ${CLAVE_MIN} caracteres`} secreto value={acceso.clave} onChangeText={(t) => setAcceso({ ...acceso, clave: t })} error={erroresAcceso.clave} />
            <BotonDegradado texto="Crear acceso" icono="key-outline" onPress={guardarAcceso} cargando={guardando} />
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}

function Conteo({ valor, texto, color }: { valor: number; texto: string; color: string }) {
  return (
    <View style={estilos.conteo} accessible accessibilityLabel={`${valor} ${texto}`}>
      <Text style={[estilos.conteoValor, { color }]}>{valor}</Text>
      <Text style={estilos.conteoTexto}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  etiqueta: { fontSize: 13, color: neutros.gris },
  grande: { fontSize: 34, fontFamily: fuentes.extra, color: colores.secundario },
  conteos: { flexDirection: 'row', gap: espacios.s },
  conteo: { flex: 1, alignItems: 'center', backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, paddingVertical: espacios.m },
  conteoValor: { fontSize: 22, fontFamily: fuentes.extra },
  conteoTexto: { fontSize: 12, color: neutros.gris },
  nota: { fontSize: 12.5, color: neutros.gris },
  enlace: { backgroundColor: colores.crema, borderRadius: radios.pildora, paddingHorizontal: espacios.l, paddingVertical: espacios.m },
  enlaceTexto: { color: colores.secundario, fontFamily: fuentes.negrita, fontSize: 13 },
  botones: { flexDirection: 'row', gap: espacios.s },
});
