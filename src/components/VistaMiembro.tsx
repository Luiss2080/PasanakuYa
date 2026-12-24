import { View } from 'react-native';

import type { MiPasanaku } from '../db/consultas';
import { cuando, fechaMedia } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';
import { ESTADOS_APORTE, MENSAJES, necesitaAceptar, pozoRonda, textoFrecuencia, totalCupos } from '../lib/pasanaku';
import { colores } from '../theme';
import { categoria } from '../ui/imagenes';
import { espacios } from '../ui/tokens';
import { Avatar, DatoChip, ImagenCategoria, Progreso } from './pasanaku';
import { Text } from './Texto';
import { Aparece, BotonDegradado, Hoja, Insignia, Separador, TituloSeccion } from './ui';

type Props = {
  m: MiPasanaku;
  /** Si se indica, el participante puede aceptar las reglas vigentes desde aquí. */
  onAceptar?: () => void;
  aceptando?: boolean;
};

/**
 * Lo que ve un participante de su pasanaku (HU-05), en su cuenta o por enlace: su estado completo,
 * el calendario y los nombres del grupo, en solo lectura. RP-05: sin teléfonos ajenos.
 */
export function VistaMiembro({ m, onAceptar, aceptando }: Props) {
  const { vista: v, datos } = m;
  const hoy = hoyISO();
  const g = datos.grupo;
  const pozo = pozoRonda(g.monto_aporte, totalCupos(datos.participantes));
  const entregadas = v.calendario.filter((c) => c.entregada).length;
  const pendienteReglas = necesitaAceptar(m.regla?.version ?? null, m.versionAceptada);

  return (
    <>
      <Aparece>
        <Hoja relleno={espacios.xl} curva className="gap-[12px]">
          <View className="flex-row items-center gap-[12px]">
            <ImagenCategoria valor={g.categoria} tamano={56} />
            <View className="flex-1">
              <Text className="text-[19px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={2}>
                {g.nombre}
              </Text>
              <Text className="text-[12.5px] text-gris dark:text-noche-gris">
                {categoria(g.categoria).texto} · {textoFrecuencia(g.frecuencia)} · organiza {m.organizador}
              </Text>
            </View>
          </View>
          <View className="bg-fondo-claro dark:bg-noche-fondo rounded-boton p-[12px] items-center">
            <Text className="text-[12.5px] text-gris dark:text-noche-gris">{v.debo > 0 ? `Debes ${v.rondasDebo.length === 1 ? 'la ronda' : 'las rondas'} ${v.rondasDebo.join(', ')}` : 'Estás al día'}</Text>
            <Text className="text-[32px] font-extra" style={{ color: v.debo > 0 ? colores.peligro : colores.exito }}>{v.debo > 0 ? formatearMonto(v.debo) : '¡Al día!'}</Text>
          </View>
          <View className="flex-row gap-[8px]">
            <DatoChip icono="cash" etiqueta="Tu cuota" valor={formatearMonto(v.yo.cuota)} />
            <DatoChip icono="wallet" etiqueta="Ya pagaste" valor={formatearMonto(v.pagado)} />
          </View>
          <View className="flex-row gap-[8px]">
            <DatoChip icono="gift" etiqueta="Pozo por ronda" valor={formatearMonto(pozo)} />
            <DatoChip icono="calendar" etiqueta="Tu turno" valor={v.misTurnos.length ? `Ronda ${v.misTurnos.join(' y ')}` : 'Sin calendario'} />
          </View>
          <Progreso valor={v.calendario.length ? entregadas / v.calendario.length : 0} />
          <Text className="text-[12.5px] text-gris dark:text-noche-gris">
            {entregadas} de {v.calendario.length} rondas entregadas
          </Text>
        </Hoja>
      </Aparece>

      {m.regla ? (
        <Aparece indice={1}>
          <Hoja className={`${pendienteReglas ? 'border-[1.5px] border-[#FDE68A] dark:border-[rgba(217,119,6,0.4)]' : ''}`} style={{ gap: espacios.m }}>
            <TituloSeccion titulo={`Reglas · versión ${m.regla.version}`} subtitulo={pendienteReglas ? 'Cambiaron o todavía no las aceptaste' : 'Ya las aceptaste'} />
            <Text className="text-[14px] text-tinta dark:text-noche-tinta leading-[21px] bg-fondo-claro dark:bg-noche-fondo rounded-boton p-[12px]">{m.regla.texto}</Text>
            {pendienteReglas ? (
              onAceptar ? (
                <BotonDegradado texto="Leí y acepto las reglas" icono="checkmark-done" onPress={onAceptar} cargando={aceptando} />
              ) : (
                <Insignia texto="Pendiente de aceptar" tono="aviso" icono="time" />
              )
            ) : (
              <Insignia texto="Aceptadas" tono="exito" icono="checkmark-circle" />
            )}
            <Text className="text-[12px] text-gris dark:text-noche-gris">{MENSAJES.RP01}</Text>
          </Hoja>
        </Aparece>
      ) : null}

      <Aparece indice={2} className="gap-[12px]">
        <TituloSeccion titulo="Calendario" subtitulo="Quién recibe cada ronda y cómo vas tú" />
        <Hoja relleno={espacios.m}>
          {v.calendario.length === 0 ? (
            <Text className="text-[12.5px] text-gris dark:text-noche-gris">El organizador todavía no generó el calendario.</Text>
          ) : (
            v.calendario.map((c, i) => {
              const e = ESTADOS_APORTE[c.miEstado];
              return (
                <View key={c.numero}>
                  {i > 0 ? <Separador /> : null}
                  <View className={`flex-row items-center gap-[12px] py-[8px] px-[4px] min-h-[54px] rounded-boton ${c.esYo ? 'bg-crema dark:bg-noche-suave' : ''}`} accessible accessibilityLabel={`Ronda ${c.numero}, ${fechaMedia(c.fecha)}, ${c.esYo ? 'te toca a ti' : `recibe ${c.beneficiario}`}, tu aporte: ${e.texto}`}>
                    <View className={`w-[32px] h-[32px] rounded-campo items-center justify-center ${c.entregada ? 'bg-[#DCFCE7] dark:bg-[rgba(22,163,74,0.18)]' : 'bg-crema dark:bg-noche-suave'}`}>
                      <Text className="font-extra text-marca dark:text-noche-marca text-[14px]" style={c.entregada && { color: colores.exito }}>{c.numero}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                        {c.esYo ? 'Tú' : c.beneficiario}
                      </Text>
                      <Text className="text-[12.5px] text-gris dark:text-noche-gris">
                        {fechaMedia(c.fecha)} · {c.entregada ? 'entregada' : cuando(c.fecha, hoy)}
                      </Text>
                    </View>
                    <Insignia texto={e.texto} tono={e.tono} />
                  </View>
                </View>
              );
            })
          )}
        </Hoja>
      </Aparece>

      <Aparece indice={3} className="gap-[12px]">
        <TituloSeccion titulo={`El grupo · ${v.companeros.length} personas`} subtitulo={MENSAJES.RP05} />
        <Hoja>
          <View className="flex-row flex-wrap gap-[12px]">
            {v.companeros.map((c) => (
              <View key={c.id} className="w-[64px] items-center gap-[4px]">
                <Avatar nombre={c.nombre} tamano={40} resaltado={c.esYo} />
                <Text className="text-[12px] font-negrita text-tinta dark:text-noche-tinta" numberOfLines={1}>
                  {c.esYo ? 'Tú' : c.nombre.split(' ')[0]}
                </Text>
              </View>
            ))}
          </View>
        </Hoja>
      </Aparece>
    </>
  );
}
