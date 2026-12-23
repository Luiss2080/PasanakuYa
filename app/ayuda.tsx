import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Redes } from '../src/components/Redes';
import { Text } from '../src/components/Texto';
import { Acordeon, Aparece, Aviso, Buscador, EncabezadoApp, Hoja, OpcionHoja, Pantalla, Separador, TituloSeccion } from '../src/components/ui';
import { volver } from '../src/components/useCarga';
import { preguntasPara } from '../src/lib/ayuda';
import { sinTildes } from '../src/lib/historial';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

/** Centro de ayuda: preguntas frecuentes en acordeón, reclamos con seguimiento y redes. */
export default function Ayuda() {
  const { usuario } = useSesion();
  const rol = usuario?.rol ?? 'participante';
  const [abierta, setAbierta] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const todas = preguntasPara(rol);
  const q = sinTildes(busqueda.trim());
  const preguntas = todas.filter((p) => !q || sinTildes(`${p.pregunta} ${p.respuesta}`).includes(q));

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Centro de ayuda" subtitulo="Respuestas rápidas para usar PasanakuYa" onAtras={volver(router)} />}>
      <Aparece>
        <Hoja relleno={espacios.l} curva style={{ gap: espacios.m }}>
          <View style={estilos.chips}>
            <View style={estilos.chip}>
              <Ionicons name="help-buoy" size={16} color="#6d28d9" />
              <Text style={estilos.chipTexto}>{todas.length} preguntas</Text>
            </View>
            <View style={estilos.chip}>
              <Ionicons name="chatbubbles" size={16} color="#6d28d9" />
              <Text style={estilos.chipTexto}>{rol === 'organizador' ? 'Reclamos de tu grupo' : 'Reclamos al organizador'}</Text>
            </View>
          </View>
          <Buscador valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar en la ayuda" />
        </Hoja>
      </Aparece>

      <Aparece indice={1} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Preguntas frecuentes" subtitulo="Toca una para ver la respuesta" />
        {preguntas.length ? (
          preguntas.map((p, i) => (
            <Acordeon key={p.id} titulo={p.pregunta} icono={p.icono as keyof typeof Ionicons.glyphMap} variante={i % 2 ? 'oscuro' : 'marca'} abierto={abierta === p.id} onAlternar={() => setAbierta(abierta === p.id ? null : p.id)}>
              <Text style={estilos.respuesta}>{p.respuesta}</Text>
            </Acordeon>
          ))
        ) : (
          <Aviso titulo="Sin resultados" mensaje="Prueba con otra palabra o manda un reclamo." imagen={imagenes.vacios.ayuda} />
        )}
      </Aparece>

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="¿Aún necesitas ayuda?" subtitulo={rol === 'organizador' ? 'Atiende lo que te consultan' : 'Contale al organizador qué pasó'} />
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="chatbubbles" texto={rol === 'organizador' ? 'Reclamos de participantes' : 'Mis reclamos'} detalle={rol === 'organizador' ? 'Revísalos y responde' : 'Manda uno nuevo y sigue su estado'} onPress={() => router.push('/reclamos')} />
          <Separador />
          <OpcionHoja icono="play-circle" texto="Ver la bienvenida otra vez" detalle="Los 3 pasos de cómo funciona" onPress={() => router.push('/bienvenida?repetir=1')} />
          <Separador />
          <OpcionHoja icono="document-text" texto="Términos y privacidad" detalle="Cómo se usan tus datos" onPress={() => router.push('/legal')} />
        </Hoja>
        <Redes />
      </Aparece>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.s },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: '#ddd6fe', backgroundColor: '#f5f3ff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipTexto: { fontSize: 13.5, fontFamily: fuentes.extra, color: neutros.tinta },
  respuesta: { fontSize: 14.5, color: neutros.gris, lineHeight: 21 },
});
