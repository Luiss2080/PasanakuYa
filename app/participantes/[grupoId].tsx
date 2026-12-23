import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, DatoChip } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Campo, Cargando, Chips, EncabezadoApp, Hoja, HojaApp, Insignia, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { actualizarParticipante, borrarParticipante, cargarGrupo, crearParticipante, resumenDe, type Participante } from '../../src/db/consultas';
import { abrirWhatsapp } from '../../src/lib/compartir';
import { formatearMonto } from '../../src/lib/format';
import { cuotaDe, validarParticipante, type ErroresParticipante } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../../src/ui/tokens';

type Form = { id: number | null; nombre: string; telefono: string; cupos: number; nota: string };
const VACIO: Form = { id: null, nombre: '', telefono: '', cupos: 1, nota: '' };

/** Participantes del grupo: alta, edición (nombre, teléfono, cupos) y baja con confirmación. */
export default function Participantes() {
  const db = useSQLiteContext();
  const { grupoId } = useLocalSearchParams<{ grupoId: string }>();
  const gid = Number(grupoId);
  const { avisar, confirmar, opciones } = useDialogos();
  const { datos, error, recargar } = useCarga(async () => {
    const d = await cargarGrupo(db, gid);
    return d ? { ...d, resumen: resumenDe(d), empezado: d.aportes.length > 0 || d.rondas.some((r) => r.entregada_en) } : null;
  });
  const [form, setForm] = useState<Form | null>(null);
  const [errores, setErrores] = useState<ErroresParticipante>({});
  const [guardando, setGuardando] = useState(false);

  function abrir(p?: Participante) {
    if (datos?.empezado && !p) {
      void avisar({ titulo: 'El pasanaku ya empezó', mensaje: 'Con aportes registrados ya no se pueden sumar personas. Crea un pasanaku nuevo para la próxima vuelta.', tipo: 'aviso' });
      return;
    }
    setErrores({});
    setForm(p ? { id: p.id, nombre: p.nombre, telefono: p.telefono ?? '', cupos: p.cupos, nota: p.nota ?? '' } : VACIO);
  }

  async function avisarCalendario(borrado: boolean) {
    if (borrado) await avisar({ titulo: 'Calendario reiniciado', mensaje: 'Cambió la cantidad de cupos: vuelve a generar el calendario de turnos.', tipo: 'aviso' });
  }

  async function guardar() {
    if (!form || !datos) return;
    const usados = datos.participantes.filter((p) => p.id !== form.id).map((p) => p.nombre);
    const e = validarParticipante({ nombre: form.nombre, telefono: form.telefono, cupos: form.cupos, nombresUsados: usados });
    setErrores(e);
    if (Object.keys(e).length) return;
    if (!form.id && datos.rondas.length && !(await confirmar({ titulo: 'Volver a generar el calendario', mensaje: 'El calendario ya está armado. Si sumas a alguien, se borra y hay que generarlo otra vez.', icono: 'calendar-outline', textoAceptar: 'Sumar igual' }))) return;
    setGuardando(true);
    try {
      const r = form.id ? await actualizarParticipante(db, form.id, form) : await crearParticipante(db, gid, form);
      setForm(null);
      await recargar();
      await avisarCalendario(r.calendarioBorrado);
    } catch (err) {
      void avisar({ titulo: 'No se pudo guardar. Intenta de nuevo.', mensaje: err instanceof Error ? err.message : undefined, tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(p: Participante) {
    if (datos?.empezado) {
      void avisar({ titulo: 'No se puede quitar', mensaje: 'El pasanaku ya tiene aportes: quitar a alguien cambiaría el pozo de todos.', tipo: 'aviso' });
      return;
    }
    const ok = await confirmar({ titulo: `Quitar a ${p.nombre}`, mensaje: `¿Seguro que quieres borrarlo? Esta acción no se puede deshacer.${datos?.rondas.length ? ' El calendario se vuelve a generar.' : ''}`, icono: 'person-remove-outline', textoAceptar: 'Quitar', peligro: true });
    if (!ok) return;
    try {
      const r = await borrarParticipante(db, p.id);
      await recargar();
      await avisarCalendario(r.calendarioBorrado);
    } catch (err) {
      void avisar({ titulo: 'No se pudo borrar', mensaje: err instanceof Error ? err.message : undefined, tipo: 'error' });
    }
  }

  function menu(p: Participante) {
    opciones(p.nombre, [
      { icono: 'ribbon-outline', texto: 'Ficha y puntualidad', detalle: 'Historial, turno, acceso y enlace', onPress: () => router.push(`/participante/${p.id}`) },
      { icono: 'create-outline', texto: 'Editar', detalle: 'Nombre, teléfono y cupos', onPress: () => abrir(p) },
      ...(p.telefono ? [{ icono: 'logo-whatsapp' as const, texto: 'Escribir por WhatsApp', detalle: p.telefono, onPress: () => void abrirWhatsapp(p.telefono, `Hola ${p.nombre.split(' ')[0]} 👋`) }] : []),
      { icono: 'trash-outline', texto: 'Quitar del grupo', peligro: true, onPress: () => void borrar(p) },
    ]);
  }

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Participantes" onAtras={() => router.back()} />}>
        <Aviso titulo="Este pasanaku ya no existe" imagen={imagenes.vacios.busqueda} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo="Participantes" subtitulo={datos?.grupo.nombre} onAtras={() => router.back()} acciones={<BotonRedondo icono="person-add" etiqueta="Sumar participante" onPress={() => abrir()} />} />}
      pie={datos && !datos.empezado ? <BotonDegradado texto="Sumar participante" icono="person-add-outline" onPress={() => abrir()} /> : undefined}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <TituloSeccion titulo={`${datos.participantes.length} ${datos.participantes.length === 1 ? 'persona' : 'personas'} · ${datos.resumen.cupos} cupos`} subtitulo={datos.empezado ? 'El pasanaku ya empezó: la lista queda fija' : 'Cada cupo es una ronda: quien tiene 2 cupos cobra 2 veces y aporta el doble'} />
              <View style={estilos.chips}>
                <DatoChip icono="cash" etiqueta="Aporte por cupo" valor={formatearMonto(datos.grupo.monto_aporte)} />
                <DatoChip icono="gift" etiqueta="Pozo" valor={formatearMonto(datos.resumen.pozo)} />
              </View>
            </Hoja>
          </Aparece>
          {datos.participantes.length === 0 ? (
            <Aparece indice={1}>
              <Aviso titulo="Todavía no hay participantes" mensaje="Suma a cada persona con su celular para mandarle recordatorios y comprobantes." imagen={imagenes.vacios.participantes} accion="Sumar participante" iconoAccion="person-add-outline" onAccion={() => abrir()} />
            </Aparece>
          ) : (
            <Aparece indice={1}>
              <Hoja relleno={espacios.m}>
                {datos.participantes.map((p, i) => (
                  <View key={p.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => menu(p)} accessibilityLabel={`${p.nombre}, ${p.cupos} ${p.cupos === 1 ? 'cupo' : 'cupos'}`} style={estilos.fila}>
                      <Avatar nombre={p.nombre} />
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {p.nombre}
                        </Text>
                        <Text style={estilos.detalle} numberOfLines={1}>
                          {[p.turno ? `Turno ${p.turno}` : 'Sin turno', p.telefono ?? 'Sin celular', `cuota ${formatearMonto(cuotaDe(datos.grupo.monto_aporte, p.cupos))}`].join(' · ')}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        {p.cupos > 1 ? <Insignia texto={`${p.cupos} cupos`} /> : null}
                        {p.usuario_id ? <Insignia texto="Con acceso" tono="exito" icono="key" /> : null}
                      </View>
                    </Pulsa>
                  </View>
                ))}
              </Hoja>
            </Aparece>
          )}
        </>
      )}

      <HojaApp visible={!!form} titulo={form?.id ? 'Editar participante' : 'Sumar participante'} subtitulo={datos?.grupo.nombre} onCerrar={() => setForm(null)}>
        {form ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.l }}>
            <Campo etiqueta="Nombre y apellido" icono="person" placeholder="Por ejemplo, Rosa Condori" value={form.nombre} onChangeText={(t) => setForm({ ...form, nombre: t })} error={errores.nombre} autoCapitalize="words" maxLength={50} />
            <Campo etiqueta="Celular (opcional)" icono="call" placeholder="71234567" value={form.telefono} onChangeText={(t) => setForm({ ...form, telefono: t })} error={errores.telefono} keyboardType="phone-pad" ayuda="Para recordatorios y comprobantes por WhatsApp" />
            <View style={{ gap: espacios.s }}>
              <Text style={estilos.etiqueta}>Cupos</Text>
              <Chips<number>
                etiqueta="Cupos"
                valor={form.cupos}
                onCambiar={(c) => (datos?.empezado ? undefined : setForm({ ...form, cupos: c }))}
                opciones={[1, 2, 3].map((n) => ({ valor: n, texto: `${n} ${n === 1 ? 'cupo' : 'cupos'}` }))}
              />
              {errores.cupos ? <Text style={estilos.error}>{errores.cupos}</Text> : <Text style={estilos.ayuda}>{datos?.empezado ? 'Ya hay aportes: los cupos no se cambian.' : `Aporta ${formatearMonto(cuotaDe(datos?.grupo.monto_aporte ?? 0, form.cupos))} por ronda y cobra ${form.cupos === 1 ? 'una vez' : `${form.cupos} veces`}.`}</Text>}
            </View>
            <Campo etiqueta="Nota (opcional)" icono="create" placeholder="Por ejemplo, paga por QR" value={form.nota} onChangeText={(t) => setForm({ ...form, nota: t })} maxLength={120} />
            <BotonDegradado texto={form.id ? 'Guardar cambios' : 'Sumar al grupo'} icono="checkmark-circle-outline" onPress={guardar} cargando={guardando} />
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', gap: espacios.s },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, minHeight: 60 },
  nombre: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  etiqueta: { fontSize: 13, fontFamily: fuentes.negrita, color: neutros.tinta, marginLeft: 4 },
  ayuda: { fontSize: 12.5, color: neutros.gris, marginLeft: 4 },
  error: { fontSize: 12.5, color: colores.peligro, fontFamily: fuentes.negrita, marginLeft: 4 },
});
