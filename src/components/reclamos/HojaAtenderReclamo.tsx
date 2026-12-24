import { View } from 'react-native';

import { Text } from '../Texto';
import { BotonDegradado, Campo, HojaApp } from '../ui';
import type { Reclamo } from '../../db/extras';
import { textoTema, type EstadoReclamo } from '../../lib/ayuda';
import { abrirWhatsapp } from '../../lib/compartir';
import { fechaMedia } from '../../lib/fechas';
import { Seguimiento } from './Seguimiento';

export type Atencion = { reclamo: Reclamo; respuesta: string; error?: string };

type Props = {
  atender: Atencion | null;
  setAtender: (a: Atencion | null) => void;
  onAvanzar: (r: Reclamo, estado: EstadoReclamo, respuesta?: string) => Promise<void>;
};

/** Hoja del organizador para atender un reclamo: marcarlo en revisión, resolverlo con respuesta o escribir por WhatsApp. */
export function HojaAtenderReclamo({ atender, setAtender, onAvanzar }: Props) {
  return (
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
        <View className="gap-[16px] pt-[12px]">
          <Text className="text-[14.5px] text-tinta dark:text-noche-tinta leading-[20px]">«{atender.reclamo.detalle}»</Text>
          <Seguimiento estado={atender.reclamo.estado} />
          {atender.reclamo.estado !== 'resuelto' ? (
            <>
              {atender.reclamo.estado === 'abierto' ? (
                <BotonDegradado
                  texto="Marcar en revisión"
                  icono="eye"
                  variante="contorno"
                  onPress={() => void onAvanzar(atender.reclamo, 'en_revision')}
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
                onPress={() => void onAvanzar(atender.reclamo, 'resuelto', atender.respuesta)}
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
  );
}
