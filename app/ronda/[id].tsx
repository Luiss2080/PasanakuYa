import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar, CampoFecha, DatoChip, Progreso } from '../../src/components/pasanaku';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Campo, Cargando, Chips, EncabezadoApp, Hoja, HojaApp, Insignia, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { cargarGrupo, entregarPozo, registrarAporte, resumenDe, type Participante } from '../../src/db/consultas';
import { cuando, fechaMedia } from '../../src/lib/fechas';
import { formatearMonto, hoyISO } from '../../src/lib/format';
import { cuotaDe, ESTADOS_APORTE, estadoAporte, METODOS, MENSAJES, pozoRonda, totalCupos, validarAporte, type Metodo } from '../../src/lib/pasanaku';
import { imagenes } from '../../src/ui/imagenes';
import { espacios } from '../../src/ui/tokens';

type Form = { participante: Participante; fecha: string; metodo: Metodo; nota: string };

/** Aportes de la ronda (HU-03): quién pagó y quién debe, registrar aportes con comprobante y entregar el pozo. */
export default function RondaDetalle() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const rid = Number(id);
  const { avisar, confirmar } = useDialogos();
  const { datos, error, recargar } = useCarga(async () => {
    const r = await db.getFirstAsync<{ grupo_id: number }>('SELECT grupo_id FROM rondas WHERE id = ?', rid);
    if (!r) return null;
    const d = await cargarGrupo(db, r.grupo_id);
    if (!d) return null;
    return { ...d, ronda: d.rondas.find((x) => x.id === rid)!, resumen: resumenDe(d) };
  });
  const [form, setForm] = useState<Form | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const hoy = hoyISO();

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Ronda" onAtras={() => router.back()} />}>
        <Aviso titulo="Esta ronda ya no existe" mensaje="Puede que el calendario se haya vuelto a generar." imagen={imagenes.vacios.busqueda} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  const ronda = datos?.ronda;
  const aportes = datos ? datos.aportes.filter((a) => a.ronda_id === rid) : [];
  const pagados = new Map(aportes.map((a) => [a.participante_id, a]));
  const pozo = datos ? pozoRonda(datos.grupo.monto_aporte, totalCupos(datos.participantes)) : 0;
  const recaudado = aportes.reduce((s, a) => s + a.monto, 0);
  const benef = datos?.participantes.find((p) => p.id === ronda?.beneficiario_id);
  const faltan = datos ? datos.participantes.filter((p) => !pagados.has(p.id)) : [];
  const esActual = !!datos && !!ronda && datos.resumen.actual?.id === ronda.id;

  function abrirRegistro(p: Participante) {
    // También se puede registrar un aporte atrasado de una ronda ya entregada (el organizador lo había cubierto).
    setErrorForm(null);
    setForm({ participante: p, fecha: hoy, metodo: 'efectivo', nota: '' });
  }

  async function guardarAporte() {
    if (!form || !datos || !ronda) return;
    const e = validarAporte({ yaExiste: pagados.has(form.participante.id), fecha: form.fecha.trim(), hoy, inicio: datos.grupo.fecha_inicio });
    setErrorForm(e);
    if (e) return;
    setGuardando(true);
    try {
      const nuevo = await registrarAporte(db, { rondaId: rid, participanteId: form.participante.id, fecha: form.fecha.trim(), metodo: form.metodo, nota: form.nota });
      setForm(null);
      await recargar();
      const ver = await confirmar({ titulo: 'Guardado correctamente.', mensaje: `Aporte de ${form.participante.nombre} registrado. Se generó su comprobante para compartir.`, icono: 'receipt-outline', textoAceptar: 'Ver comprobante', textoCancelar: 'Seguir cobrando' });
      if (ver) router.push(`/comprobante/${nuevo}`);
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function entregar() {
    if (!ronda || !benef) return;
    const mensaje = faltan.length
      ? `Todavía faltan ${faltan.length} aportes (${faltan.map((p) => p.nombre.split(' ')[0]).join(', ')}). Se entrega ${formatearMonto(recaudado)} de ${formatearMonto(pozo)} y lo que falte queda como deuda.`
      : `Se entrega el pozo completo de ${formatearMonto(recaudado)} a ${benef.nombre}.`;
    if (!(await confirmar({ titulo: `Entregar el pozo a ${benef.nombre.split(' ')[0]}`, mensaje, icono: 'gift-outline', textoAceptar: 'Entregar' }))) return;
    try {
      await entregarPozo(db, rid);
      await recargar();
      void avisar({ titulo: '¡Pozo entregado!', mensaje: `${benef.nombre} recibió el pozo de la ronda ${ronda.numero}.`, tipo: 'exito' });
    } catch (err) {
      void avisar({ titulo: 'No se pudo entregar', mensaje: err instanceof Error ? err.message : undefined, tipo: 'aviso' });
    }
  }

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo={ronda ? `Ronda ${ronda.numero}` : 'Ronda'} subtitulo={datos?.grupo.nombre} onAtras={() => router.back()} />}
      pie={ronda && !ronda.entregada_en && esActual ? <BotonDegradado texto={faltan.length ? `Entregar pozo (faltan ${faltan.length})` : 'Entregar el pozo'} icono="gift-outline" onPress={entregar} /> : undefined}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos || !ronda ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva className="gap-[12px]">
              <View className="flex-row items-center gap-[12px]">
                <Avatar nombre={benef?.nombre ?? '?'} tamano={56} resaltado />
                <View className="flex-1">
                  <Text className="text-[13px] text-gris dark:text-noche-gris">{ronda.entregada_en ? 'Recibió el pozo' : 'Recibe el pozo'}</Text>
                  <Text className="text-[20px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                    {benef?.nombre ?? 'Sin asignar'}
                  </Text>
                </View>
                <Image source={imagenes.ilustraciones.pozo} style={estilos.pozoImagen} resizeMode="contain" accessibilityIgnoresInvertColors />
              </View>
              <View className="flex-row items-baseline gap-[8px]">
                <Text className="text-[30px] font-extra text-marca dark:text-noche-marca">{formatearMonto(recaudado)}</Text>
                <Text className="text-[13px] text-gris dark:text-noche-gris">de {formatearMonto(pozo)}</Text>
              </View>
              <Progreso valor={pozo ? recaudado / pozo : 0} />
              <View className="flex-row gap-[8px]">
                <DatoChip icono="calendar" etiqueta="Fecha límite" valor={`${fechaMedia(ronda.fecha)}`} />
                <DatoChip icono={ronda.entregada_en ? 'checkmark-done' : 'time'} etiqueta={ronda.entregada_en ? 'Entregada' : 'Estado'} valor={ronda.entregada_en ? fechaMedia(ronda.entregada_en) : esActual ? `En curso · ${cuando(ronda.fecha, hoy)}` : 'Pendiente'} tono={ronda.entregada_en ? 'exito' : undefined} />
              </View>
              <Text className="text-[12.5px] text-gris dark:text-noche-gris">{MENSAJES.RP04}</Text>
            </Hoja>
          </Aparece>

          <Aparece indice={1} className="gap-[12px]">
            <TituloSeccion titulo={`Aportes · ${aportes.length} de ${datos.participantes.length}`} subtitulo={faltan.length ? 'Toca a quien falta para registrar su aporte' : 'Todos aportaron en esta ronda'} />
            {aportes.length === 0 && faltan.length === 0 ? (
              <Aviso titulo="Sin participantes" imagen={imagenes.vacios.aportes} />
            ) : (
              <Hoja relleno={espacios.m}>
                {[...faltan, ...datos.participantes.filter((p) => pagados.has(p.id))].map((p, i) => {
                  const a = pagados.get(p.id);
                  const e = ESTADOS_APORTE[estadoAporte(a?.fecha, ronda.fecha, hoy)];
                  return (
                    <View key={p.id}>
                      {i > 0 ? <Separador /> : null}
                      <Pulsa
                        onPress={() => (a ? router.push(`/comprobante/${a.id}`) : abrirRegistro(p))}
                        accessibilityLabel={a ? `${p.nombre}, pagó, ver comprobante` : `${p.nombre}, registrar aporte`}
                        className="flex-row items-center gap-[12px] py-[8px] min-h-[58px]"
                      >
                        <Avatar nombre={p.nombre} tamano={40} />
                        <View className="flex-1">
                          <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                            {p.nombre}
                            {p.id === benef?.id ? ' · cobra' : ''}
                          </Text>
                          <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                            {a ? `${fechaMedia(a.fecha)} · ${METODOS.find((m) => m.valor === a.metodo)?.texto ?? a.metodo} · ${a.comprobante ?? ''}` : `Cuota ${formatearMonto(cuotaDe(datos.grupo.monto_aporte, p.cupos))}`}
                          </Text>
                        </View>
                        {a ? <Insignia texto={e.texto} tono={e.tono} /> : <View className="bg-marca rounded-pildora px-[14px] py-[8px]"><Text className="text-white font-extra text-[13px]">Registrar</Text></View>}
                      </Pulsa>
                    </View>
                  );
                })}
              </Hoja>
            )}
          </Aparece>
        </>
      )}

      <HojaApp visible={!!form} titulo="Registrar aporte" subtitulo={form ? `${form.participante.nombre} · ronda ${ronda?.numero}` : undefined} onCerrar={() => setForm(null)}>
        {form && datos ? (
          <View className="gap-[16px] pt-[16px]">
            <View className="bg-crema dark:bg-noche-suave rounded-boton p-[16px] items-center">
              <Text className="text-[13px] text-gris dark:text-noche-gris">Monto del aporte</Text>
              <Text className="text-[30px] font-extra text-marca dark:text-noche-marca">{formatearMonto(cuotaDe(datos.grupo.monto_aporte, form.participante.cupos))}</Text>
              <Text className="text-[12.5px] text-gris dark:text-noche-gris">{form.participante.cupos > 1 ? `${form.participante.cupos} cupos × ${formatearMonto(datos.grupo.monto_aporte)}` : 'Un cupo'}</Text>
            </View>
            <CampoFecha etiqueta="Fecha del pago" valor={form.fecha} onCambiar={(f) => setForm({ ...form, fecha: f })} />
            {ronda && form.fecha > ronda.fecha ? <Text className="text-[13px] text-aviso dark:text-[#FBBF24] font-negrita">Fuera de fecha: la ronda vencía el {fechaMedia(ronda.fecha)}.</Text> : null}
            <View className="gap-[8px]">
              <Text className="text-[13px] font-negrita text-tinta dark:text-noche-tinta ml-[4px]">Cómo pagó</Text>
              <Chips<Metodo> etiqueta="Método de pago" valor={form.metodo} onCambiar={(m) => setForm({ ...form, metodo: m })} opciones={METODOS.map((m) => ({ valor: m.valor, texto: m.texto, icono: m.icono }))} />
            </View>
            <Campo etiqueta="Nota (opcional)" icono="create" placeholder="Por ejemplo, pagó su hija" value={form.nota} onChangeText={(t) => setForm({ ...form, nota: t })} maxLength={120} />
            {errorForm ? <Text className="text-[13.5px] text-peligro dark:text-[#F87171] font-negrita text-center">{errorForm}</Text> : null}
            <BotonDegradado texto="Guardar y generar comprobante" icono="receipt-outline" onPress={guardarAporte} cargando={guardando} />
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  pozoImagen: { width: 84, height: 56 },
});
