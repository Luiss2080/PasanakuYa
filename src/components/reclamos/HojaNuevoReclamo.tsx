import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '../Texto';
import { BotonDegradado, Campo, Chips, HojaApp } from '../ui';
import { DETALLE_MAX, TEMAS_RECLAMO, type validarReclamo } from '../../lib/ayuda';

export type FormReclamo = { participanteId: number | null; tema: string; detalle: string };

type Props = {
  form: FormReclamo | null;
  setForm: (f: FormReclamo | null) => void;
  errores: ReturnType<typeof validarReclamo>;
  enviando: boolean;
  onEnviar: () => void;
  pasanakus: { id: number; nombre: string }[];
};

/** Hoja para que el participante le mande un reclamo al organizador (pasanaku, tema y detalle). */
export function HojaNuevoReclamo({ form, setForm, errores, enviando, onEnviar, pasanakus }: Props) {
  return (
    <HojaApp
      visible={!!form}
      titulo="Nuevo reclamo"
      subtitulo="Le llega al organizador del pasanaku"
      onCerrar={() => setForm(null)}
    >
      {form ? (
        <View className="gap-[16px] pt-[12px]">
          <View className="gap-[8px]">
            <Text className="text-[14px] font-extra text-tinta dark:text-noche-tinta">Pasanaku</Text>
            <Chips
              etiqueta="Pasanaku"
              valor={form.participanteId}
              onCambiar={(v) => setForm({ ...form, participanteId: v })}
              opciones={pasanakus.map((p) => ({ valor: p.id, texto: p.nombre }))}
            />
            {errores.pasanaku ? <Text className="text-[13px] text-peligro dark:text-[#F87171]">{errores.pasanaku}</Text> : null}
          </View>
          <View className="gap-[8px]">
            <Text className="text-[14px] font-extra text-tinta dark:text-noche-tinta">Tema</Text>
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
            {errores.tema ? <Text className="text-[13px] text-peligro dark:text-[#F87171]">{errores.tema}</Text> : null}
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
            onPress={onEnviar}
            cargando={enviando}
          />
        </View>
      ) : null}
    </HojaApp>
  );
}
