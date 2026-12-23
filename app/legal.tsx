import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, Chips, EncabezadoApp, Hoja, Pantalla } from '../src/components/ui';
import { volver } from '../src/components/useCarga';
import { NOMBRE } from '../src/theme';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Seccion = 'terminos' | 'privacidad' | 'acerca';

const TEXTOS: Record<Exclude<Seccion, 'acerca'>, { titulo: string; parrafos: string[] }[]> = {
  terminos: [
    {
      titulo: 'Qué hace la app',
      parrafos: [
        `${NOMBRE} ayuda a llevar las cuentas de un pasanaku: participantes, turnos, aportes, entregas del pozo y quién debe. No guarda ni mueve dinero: los pagos se hacen entre las personas, como siempre.`,
      ],
    },
    {
      titulo: 'El organizador',
      parrafos: [
        'Quien organiza es responsable de cargar datos correctos y de entregar cada pozo. Las reglas del grupo las escribe el organizador y cada participante las acepta en su cuenta; si cambian, se piden aceptar otra vez.',
      ],
    },
    {
      titulo: 'Los participantes',
      parrafos: [
        'Cada participante ve su estado, su calendario y sus comprobantes. Si algo no coincide, puede mandar un reclamo al organizador desde Ayuda.',
      ],
    },
  ],
  privacidad: [
    {
      titulo: 'Dónde están tus datos',
      parrafos: [
        'Todo se guarda solo en este teléfono, en una base local. La app funciona sin internet y no envía tus datos a ningún servidor.',
      ],
    },
    {
      titulo: 'Qué ven los demás',
      parrafos: [
        'Los participantes ven los nombres del resto del grupo, nunca sus celulares. El enlace de consulta muestra solo los datos de esa persona.',
      ],
    },
    {
      titulo: 'Contraseñas y respaldo',
      parrafos: [
        'Las contraseñas se guardan cifradas con sal. El respaldo es un archivo que vos elegís dónde guardar; tratalo como un documento privado.',
      ],
    },
    {
      titulo: 'Notificaciones',
      parrafos: [
        'Los recordatorios se programan en el propio teléfono. Podés apagarlos en Preferencias cuando quieras.',
      ],
    },
  ],
};

/** Términos, privacidad y acerca de (con la versión instalada). */
export default function Legal() {
  const [seccion, setSeccion] = useState<Seccion>('terminos');
  const version = Constants.expoConfig?.version ?? '—';
  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo="Términos y privacidad"
          subtitulo={`${NOMBRE} ${version}`}
          onAtras={volver(router)}
        />
      }
    >
      <Aparece>
        <Hoja>
          <Chips<Seccion>
            etiqueta="Sección"
            valor={seccion}
            onCambiar={setSeccion}
            opciones={[
              { valor: 'terminos', texto: 'Términos', icono: 'document-text-outline' },
              { valor: 'privacidad', texto: 'Privacidad', icono: 'shield-checkmark-outline' },
              { valor: 'acerca', texto: 'Acerca de', icono: 'information-circle-outline' },
            ]}
          />
        </Hoja>
      </Aparece>
      {seccion === 'acerca' ? (
        <Aparece key="acerca" indice={1}>
          <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
            <Text style={estilos.titulo}>{NOMBRE}</Text>
            <View style={estilos.fila}>
              <Text style={estilos.gris}>Versión</Text>
              <Text style={estilos.valor}>{version}</Text>
            </View>
            <View style={estilos.fila}>
              <Text style={estilos.gris}>Funciona sin internet</Text>
              <Text style={estilos.valor}>Sí</Text>
            </View>
            <View style={estilos.fila}>
              <Text style={estilos.gris}>Datos</Text>
              <Text style={estilos.valor}>Solo en este teléfono</Text>
            </View>
            <Text style={estilos.parrafo}>
              Hecha para los pasanakus de barrio, feria, trabajo y familia de Bolivia.
            </Text>
          </Hoja>
        </Aparece>
      ) : (
        TEXTOS[seccion].map((b, i) => (
          <Aparece key={`${seccion}-${b.titulo}`} indice={i + 1}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.s }}>
              <Text style={estilos.titulo}>{b.titulo}</Text>
              {b.parrafos.map((p) => (
                <Text key={p} style={estilos.parrafo}>
                  {p}
                </Text>
              ))}
            </Hoja>
          </Aparece>
        ))
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontSize: 17, fontFamily: fuentes.extra, color: neutros.tinta },
  parrafo: { fontSize: 14.5, color: neutros.gris, lineHeight: 21 },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  gris: { fontSize: 14.5, color: neutros.gris },
  valor: { fontSize: 14.5, fontFamily: fuentes.extra, color: neutros.tinta },
});
