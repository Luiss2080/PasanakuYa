import { StyleSheet, View } from 'react-native';

import type { MiPasanaku } from '../db/consultas';
import { cuando, fechaMedia } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';
import { ESTADOS_APORTE, MENSAJES, necesitaAceptar, pozoRonda, textoFrecuencia, totalCupos } from '../lib/pasanaku';
import { colores } from '../theme';
import { categoria } from '../ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../ui/tokens';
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
        <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
          <View style={estilos.fila}>
            <ImagenCategoria valor={g.categoria} tamano={56} />
            <View style={{ flex: 1 }}>
              <Text style={estilos.titulo} numberOfLines={2}>
                {g.nombre}
              </Text>
              <Text style={estilos.detalle}>
                {categoria(g.categoria).texto} · {textoFrecuencia(g.frecuencia)} · organiza {m.organizador}
              </Text>
            </View>
          </View>
          <View style={estilos.estado}>
            <Text style={estilos.detalle}>{v.debo > 0 ? `Debes ${v.rondasDebo.length === 1 ? 'la ronda' : 'las rondas'} ${v.rondasDebo.join(', ')}` : 'Estás al día'}</Text>
            <Text style={[estilos.grande, { color: v.debo > 0 ? colores.peligro : colores.exito }]}>{v.debo > 0 ? formatearMonto(v.debo) : '¡Al día!'}</Text>
          </View>
          <View style={estilos.chips}>
            <DatoChip icono="cash" etiqueta="Tu cuota" valor={formatearMonto(v.yo.cuota)} />
            <DatoChip icono="wallet" etiqueta="Ya pagaste" valor={formatearMonto(v.pagado)} />
          </View>
          <View style={estilos.chips}>
            <DatoChip icono="gift" etiqueta="Pozo por ronda" valor={formatearMonto(pozo)} />
            <DatoChip icono="calendar" etiqueta="Tu turno" valor={v.misTurnos.length ? `Ronda ${v.misTurnos.join(' y ')}` : 'Sin calendario'} />
          </View>
          <Progreso valor={v.calendario.length ? entregadas / v.calendario.length : 0} />
          <Text style={estilos.detalle}>
            {entregadas} de {v.calendario.length} rondas entregadas
          </Text>
        </Hoja>
      </Aparece>

      {m.regla ? (
        <Aparece indice={1}>
          <Hoja style={[{ gap: espacios.m }, pendienteReglas && estilos.hojaAviso]}>
            <TituloSeccion titulo={`Reglas · versión ${m.regla.version}`} subtitulo={pendienteReglas ? 'Cambiaron o todavía no las aceptaste' : 'Ya las aceptaste'} />
            <Text style={estilos.reglas}>{m.regla.texto}</Text>
            {pendienteReglas ? (
              onAceptar ? (
                <BotonDegradado texto="Leí y acepto las reglas" icono="checkmark-done" onPress={onAceptar} cargando={aceptando} />
              ) : (
                <Insignia texto="Pendiente de aceptar" tono="aviso" icono="time" />
              )
            ) : (
              <Insignia texto="Aceptadas" tono="exito" icono="checkmark-circle" />
            )}
            <Text style={estilos.nota}>{MENSAJES.RP01}</Text>
          </Hoja>
        </Aparece>
      ) : null}

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Calendario" subtitulo="Quién recibe cada ronda y cómo vas tú" />
        <Hoja relleno={espacios.m}>
          {v.calendario.length === 0 ? (
            <Text style={estilos.detalle}>El organizador todavía no generó el calendario.</Text>
          ) : (
            v.calendario.map((c, i) => {
              const e = ESTADOS_APORTE[c.miEstado];
              return (
                <View key={c.numero}>
                  {i > 0 ? <Separador /> : null}
                  <View style={[estilos.ronda, c.esYo && estilos.rondaMia]} accessible accessibilityLabel={`Ronda ${c.numero}, ${fechaMedia(c.fecha)}, ${c.esYo ? 'te toca a ti' : `recibe ${c.beneficiario}`}, tu aporte: ${e.texto}`}>
                    <View style={[estilos.numero, c.entregada && estilos.numeroHecho]}>
                      <Text style={[estilos.numeroTexto, c.entregada && { color: colores.exito }]}>{c.numero}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={estilos.nombre} numberOfLines={1}>
                        {c.esYo ? 'Tú' : c.beneficiario}
                      </Text>
                      <Text style={estilos.detalle}>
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

      <Aparece indice={3} style={{ gap: espacios.m }}>
        <TituloSeccion titulo={`El grupo · ${v.companeros.length} personas`} subtitulo={MENSAJES.RP05} />
        <Hoja>
          <View style={estilos.companeros}>
            {v.companeros.map((c) => (
              <View key={c.id} style={estilos.companero}>
                <Avatar nombre={c.nombre} tamano={40} resaltado={c.esYo} />
                <Text style={estilos.companeroNombre} numberOfLines={1}>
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

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  titulo: { fontSize: 19, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  estado: { backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, padding: espacios.m, alignItems: 'center' },
  grande: { fontSize: 32, fontFamily: fuentes.extra },
  chips: { flexDirection: 'row', gap: espacios.s },
  hojaAviso: { borderWidth: 1.5, borderColor: '#FDE68A' },
  reglas: { fontSize: 14, color: neutros.tinta, lineHeight: 21, backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, padding: espacios.m },
  nota: { fontSize: 12, color: neutros.gris },
  ronda: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, paddingHorizontal: espacios.xs, minHeight: 54, borderRadius: radios.boton },
  rondaMia: { backgroundColor: colores.crema },
  numero: { width: 32, height: 32, borderRadius: 16, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  numeroHecho: { backgroundColor: '#DCFCE7' },
  numeroTexto: { fontFamily: fuentes.extra, color: colores.secundario, fontSize: 14 },
  nombre: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  companeros: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.m },
  companero: { width: 64, alignItems: 'center', gap: 4 },
  companeroNombre: { fontSize: 12, fontFamily: fuentes.negrita, color: neutros.tinta },
});
