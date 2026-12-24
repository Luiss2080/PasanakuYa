import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Chips, EncabezadoApp, Hoja, IconoMarca, Interruptor, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { volver } from '../src/components/useCarga';
import { calcularRecordatorios } from '../src/db/extras';
import { OPCIONES_TEMA, OPCIONES_TEXTO, PREFERENCIAS_INICIALES, type Preferencias as Prefs } from '../src/lib/preferencias';
import { usePreferencias } from '../src/preferencias';
import { programarRecordatorios } from '../src/servicios/recordatorios';
import { espacios } from '../src/ui/tokens';

function Fila({ icono, titulo, detalle, children }: { icono: Parameters<typeof IconoMarca>[0]['icono']; titulo: string; detalle?: string; children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-[12px]">
      <IconoMarca icono={icono} tamano={44} variante="suave" />
      <View className="flex-1">
        <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta">{titulo}</Text>
        {detalle ? <Text className="text-[13px] text-gris dark:text-noche-gris leading-[18px]">{detalle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Preferencias de la cuenta: recordatorios, tema, tamaño de letra, movimiento e historial. Se guardan en el teléfono. */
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
    if (await confirmar({ titulo: '¿Volver a lo inicial?', mensaje: 'Se restablecen recordatorios, tema, letra, movimiento e historial.', icono: 'refresh', textoAceptar: 'Restablecer' })) await guardar(PREFERENCIAS_INICIALES, 'Preferencias restablecidas');
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Preferencias" subtitulo="Ajusta la app a tu gusto" onAtras={volver(router)} />}>
      <Aparece className="gap-[12px]">
        <TituloSeccion titulo="Recordatorios" subtitulo="Notificaciones del teléfono" />
        <Hoja relleno={espacios.l} className="gap-[16px]">
          <Fila icono="notifications" titulo="Avisarme" detalle={usuario?.rol === 'organizador' ? 'El día que vence cada ronda' : 'Aporte por vencer y día de tu turno'}>
            <Interruptor etiqueta="Recordatorios en el teléfono" valor={prefs.notificaciones} onCambiar={(v) => void guardar({ notificaciones: v }, v ? 'Recordatorios activados' : 'Recordatorios apagados')} />
          </Fila>
          <Separador />
          <View className="gap-[8px]">
            <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta">Avisar el aporte con anticipación</Text>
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
            <Text className="text-[13px] text-gris dark:text-noche-gris leading-[18px]">También define cuándo aparece «por vencer» en tus avisos.</Text>
          </View>
          {estado || Platform.OS === 'web' ? <Text className="text-[13px] font-negrita text-marca dark:text-noche-marca">{estado ?? 'En el navegador no se programan notificaciones: en el teléfono sí.'}</Text> : null}
        </Hoja>
      </Aparece>

      <Aparece indice={1} className="gap-[12px]">
        <TituloSeccion titulo="Apariencia" subtitulo="Tema, lectura y movimiento" />
        <Hoja relleno={espacios.l} className="gap-[16px]">
          <View className="gap-[8px]">
            <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta">Tema</Text>
            <Chips etiqueta="Tema" valor={prefs.tema} onCambiar={(v) => void guardar({ tema: v }, v === 'sistema' ? 'Tema del teléfono' : v === 'oscuro' ? 'Tema oscuro' : 'Tema claro')} opciones={OPCIONES_TEMA} />
            <Text className="text-[13px] text-gris dark:text-noche-gris leading-[18px]">«Sistema» usa el modo claro u oscuro de tu teléfono.</Text>
          </View>
          <Separador />
          <View className="gap-[8px]">
            <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta">Tamaño de letra</Text>
            <Chips etiqueta="Tamaño de letra" valor={prefs.texto} onCambiar={(v) => void guardar({ texto: v })} opciones={OPCIONES_TEXTO} />
            <View className="bg-crema dark:bg-noche-suave rounded-campo p-[12px]">
              <Text className="text-[15px] text-tinta dark:text-noche-tinta">Así se ve: «La ronda 3 vence el viernes».</Text>
            </View>
          </View>
          <Separador />
          <Fila icono="sparkles" titulo="Reducir animaciones" detalle="Sin entradas, contadores ni brillos">
            <Interruptor etiqueta="Reducir animaciones" valor={prefs.movimiento === 'reducido'} onCambiar={(v) => void guardar({ movimiento: v ? 'reducido' : 'sistema' })} />
          </Fila>
        </Hoja>
      </Aparece>

      <Aparece indice={2} className="gap-[12px]">
        <TituloSeccion titulo="Historial" />
        <Hoja relleno={espacios.l} className="gap-[16px]">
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
