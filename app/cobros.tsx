import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Avatar, DatoChip } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, Cargando, Chips, EncabezadoApp, Hoja, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { useCarga } from '../src/components/useCarga';
import { listarCobros, type Cobro } from '../src/db/consultas';
import { abrirWhatsapp } from '../src/lib/compartir';
import { formatearMonto } from '../src/lib/format';
import { redondear, textoRecordatorio } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Vista = 'vencidos' | 'ronda';

/** Cobrar: deudas vencidas y aportes pendientes de la ronda en curso de todos los pasanakus. */
export default function Cobros() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { opciones } = useDialogos();
  const [vista, setVista] = useState<Vista>('vencidos');
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => listarCobros(db, usuario!.id));

  const lista = datos ? datos[vista] : [];
  const total = (l: Cobro[]) => redondear(l.reduce((s, c) => s + c.monto, 0));

  function menu(c: Cobro) {
    opciones(c.nombre, [
      { icono: 'cash-outline', texto: `Registrar aporte de la ronda ${c.rondas[0]}`, detalle: c.grupo, onPress: () => c.rondaId && router.push(`/ronda/${c.rondaId}`) },
      {
        icono: 'logo-whatsapp',
        texto: 'Recordar por WhatsApp',
        detalle: c.telefono ?? 'Sin celular: elegís el chat',
        onPress: () => void abrirWhatsapp(c.telefono, c.vencido ? textoRecordatorio({ nombre: c.nombre, grupo: c.grupo, rondas: c.rondas, monto: c.monto }) : `Hola ${c.nombre.split(' ')[0]} 👋, te recordamos tu aporte de ${formatearMonto(c.monto)} de la ronda ${c.rondas[0]} del pasanaku «${c.grupo}». ¡Gracias!`),
      },
      { icono: 'person-outline', texto: 'Ver ficha', onPress: () => router.push(`/participante/${c.participanteId}`) },
    ]);
  }

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo="Cobrar" subtitulo="Lo que falta en todos tus pasanakus" />}
      barra="cobros"
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View style={estilos.chips}>
                <DatoChip icono="alert-circle" etiqueta="Atrasado" valor={formatearMonto(total(datos.vencidos))} tono={datos.vencidos.length ? 'peligro' : 'exito'} />
                <DatoChip icono="time" etiqueta="Ronda en curso" valor={formatearMonto(total(datos.ronda))} />
              </View>
              <Chips<Vista>
                etiqueta="Qué cobrar"
                valor={vista}
                onCambiar={setVista}
                opciones={[
                  { valor: 'vencidos', texto: 'Atrasados', icono: 'alert-circle-outline', contador: datos.vencidos.length },
                  { valor: 'ronda', texto: 'Esta ronda', icono: 'time-outline', contador: datos.ronda.length },
                ]}
              />
            </Hoja>
          </Aparece>
          {lista.length === 0 ? (
            <Aparece indice={1}>
              <Aviso titulo={vista === 'vencidos' ? '¡Nadie está atrasado!' : 'Todos pagaron la ronda en curso'} mensaje="Cuando haya aportes pendientes, aparecen acá para cobrarlos o recordarlos." imagen={imagenes.vacios.cobros} />
            </Aparece>
          ) : (
            <Aparece indice={1} style={{ gap: espacios.m }}>
              <TituloSeccion titulo={vista === 'vencidos' ? 'Con rondas vencidas' : 'Falta pagar en la ronda en curso'} subtitulo="Tocá para cobrar o mandar un recordatorio" />
              <Hoja relleno={espacios.m}>
                {lista.map((c, i) => (
                  <View key={`${c.grupoId}-${c.participanteId}`}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => menu(c)} accessibilityLabel={`${c.nombre}, ${c.grupo}, ${formatearMonto(c.monto)}`} style={estilos.fila}>
                      <Avatar nombre={c.nombre} tamano={42} />
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {c.nombre}
                        </Text>
                        <Text style={estilos.detalle} numberOfLines={1}>
                          {c.grupo} · {c.rondas.length === 1 ? `ronda ${c.rondas[0]}` : `rondas ${c.rondas.join(', ')}`}
                        </Text>
                      </View>
                      <Text style={[estilos.monto, c.vencido && { color: colores.peligro }]}>{formatearMonto(c.monto)}</Text>
                    </Pulsa>
                  </View>
                ))}
              </Hoja>
            </Aparece>
          )}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', gap: espacios.s },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, minHeight: 58 },
  nombre: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  monto: { fontSize: 15, fontFamily: fuentes.extra, color: colores.secundario },
});
