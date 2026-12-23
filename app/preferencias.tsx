import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Chips, EncabezadoApp, Hoja, IconoMarca, Interruptor, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { volver } from '../src/components/useCarga';
import { calcularRecordatorios } from '../src/db/extras';
import { OPCIONES_TEXTO, PREFERENCIAS_INICIALES, type Preferencias as Prefs } from '../src/lib/preferencias';
import { usePreferencias } from '../src/preferencias';
import { programarRecordatorios } from '../src/servicios/recordatorios';
import { colores } from '../src/theme';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

function Fila({ icono, titulo, detalle, children }: { icono: Parameters<typeof IconoMarca>[0]['icono']; titulo: string; detalle?: string; children: ReactNode }) {
  return (
    <View style={estilos.fila}>
      <IconoMarca icono={icono} tamano={44} variante="suave" />
      <View style={{ flex: 1 }}>
        <Text style={estilos.titulo}>{titulo}</Text>
        {detalle ? <Text style={estilos.detalle}>{detalle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Preferencias de la cuenta: recordatorios, tamaño de letra, movimiento e historial. Se guardan en el teléfono. */
export default function Preferencias() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { prefs, cambiar } = usePreferencias();
  const { toast, confirmar, avisar } = useDialogos();
  const [estado, setEstado] = useState<string | null>(null);

  async function guardar(c: Partial<Prefs>, texto = 'Preferencia guardada') {
    await cambiar(c);
    toast({ texto, icono: 'checkmark-circle' });
    if (('notificaciones' in c || 'diasAviso' in c) && usuario) {
      const siguiente = { ...prefs, ...c };
      const lista = await calcularRecordatorios(db, usuario.id, usuario.rol, siguiente.diasAviso);
      const r = await programarRecordatorios(lista, siguiente.notificaciones);
      setEstado(r === 'programados' ? `${Math.min(lista.length, 40)} recordatorios programados` : r === 'sin_permiso' ? 'El teléfono no dio permiso para notificaciones' : r === 'no_disponible' ? 'En el navegador no se programan: en el teléfono sí' : 'Recordatorios apagados');
      if (r === 'sin_permiso') void avisar({ titulo: 'Sin permiso', mensaje: 'Activa las notificaciones de PasanakuYa en los ajustes del teléfono.', tipo: 'aviso' });
    }
  }

  async function restablecer() {
    if (await confirmar({ titulo: '¿Volver a lo inicial?', mensaje: 'Se restablecen recordatorios, letra, movimiento e historial.', icono: 'refresh', textoAceptar: 'Restablecer' })) await guardar(PREFERENCIAS_INICIALES, 'Preferencias restablecidas');
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Preferencias" subtitulo="Ajusta la app a tu gusto" onAtras={volver(router)} />}>
      <Aparece style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Recordatorios" subtitulo="Notificaciones del teléfono" />
        <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
          <Fila icono="notifications" titulo="Avisarme" detalle={usuario?.rol === 'organizador' ? 'El día que vence cada ronda' : 'Aporte por vencer y día de tu turno'}>
            <Interruptor etiqueta="Recordatorios en el teléfono" valor={prefs.notificaciones} onCambiar={(v) => void guardar({ notificaciones: v }, v ? 'Recordatorios activados' : 'Recordatorios apagados')} />
          </Fila>
          <Separador />
          <View style={{ gap: espacios.s }}>
            <Text style={estilos.titulo}>Avisar el aporte con anticipación</Text>
            <Chips<1 | 2 | 3>
              etiqueta="Días antes"
              valor={prefs.diasAviso}
              onCambiar={(v) => void guardar({ diasAviso: v })}
              opciones={[
                { valor: 1, texto: '1 día antes' },
                { valor: 2, texto: '2 días' },
                { valor: 3, texto: '3 días' },
              ]}
            />
            <Text style={estilos.detalle}>También define cuándo aparece «por vencer» en tus avisos.</Text>
          </View>
          {estado || Platform.OS === 'web' ? <Text style={estilos.estado}>{estado ?? 'En el navegador no se programan notificaciones: en el teléfono sí.'}</Text> : null}
        </Hoja>
      </Aparece>

      <Aparece indice={1} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Apariencia" subtitulo="Lectura y movimiento" />
        <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
          <View style={{ gap: espacios.s }}>
            <Text style={estilos.titulo}>Tamaño de letra</Text>
            <Chips etiqueta="Tamaño de letra" valor={prefs.texto} onCambiar={(v) => void guardar({ texto: v })} opciones={OPCIONES_TEXTO} />
            <View style={estilos.muestra}>
              <Text style={estilos.muestraTexto}>Así se ve: «La ronda 3 vence el viernes».</Text>
            </View>
          </View>
          <Separador />
          <Fila icono="sparkles" titulo="Reducir animaciones" detalle="Sin entradas, contadores ni brillos">
            <Interruptor etiqueta="Reducir animaciones" valor={prefs.movimiento === 'reducido'} onCambiar={(v) => void guardar({ movimiento: v ? 'reducido' : 'sistema' })} />
          </Fila>
        </Hoja>
      </Aparece>

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Historial" />
        <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
          <Fila icono="calendar" titulo="Agrupar por fecha" detalle="Hoy, Ayer, Esta semana…">
            <Interruptor etiqueta="Agrupar el historial por fecha" valor={prefs.agruparHistorial} onCambiar={(v) => void guardar({ agruparHistorial: v })} />
          </Fila>
        </Hoja>
      </Aparece>

      <Aparece indice={3}>
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="refresh" texto="Restablecer preferencias" detalle="Volver a lo inicial" onPress={restablecer} />
        </Hoja>
      </Aparece>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  titulo: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 13, color: neutros.gris, lineHeight: 18 },
  estado: { fontSize: 13, fontFamily: fuentes.negrita, color: colores.secundario },
  muestra: { backgroundColor: colores.crema, borderRadius: radios.campo, padding: espacios.m },
  muestraTexto: { fontSize: 15, color: neutros.tinta },
});
