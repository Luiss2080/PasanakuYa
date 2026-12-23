import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Avatar } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, EncabezadoApp, Hoja, HojaApp, Insignia, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { CLAVE_MIN } from '../src/lib/roles';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

/** Ajustes: perfil, contraseña, respaldo (organizador), acerca de y cerrar sesión. */
export default function Ajustes() {
  const { usuario, nombreRol, salir, cambiarClave, guardarPerfil, puede } = useSesion();
  const { avisar, confirmar } = useDialogos();

  const [perfil, setPerfil] = useState<{ nombre: string; telefono: string } | null>(null);
  const [erroresPerfil, setErroresPerfil] = useState<{ nombre?: string; telefono?: string }>({});
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);

  const [hojaClave, setHojaClave] = useState(false);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erroresClave, setErroresClave] = useState<{ actual?: string; nueva?: string; repetir?: string }>({});
  const [guardandoClave, setGuardandoClave] = useState(false);

  async function guardarDatos() {
    if (!perfil) return;
    setGuardandoPerfil(true);
    const r = await guardarPerfil(perfil.nombre, perfil.telefono);
    setGuardandoPerfil(false);
    if (!r.ok) {
      setErroresPerfil({ [r.campo === 'telefono' ? 'telefono' : 'nombre']: r.error });
      return;
    }
    setPerfil(null);
    void avisar({ titulo: 'Guardado correctamente.', tipo: 'exito' });
  }

  async function guardarClave() {
    const e: typeof erroresClave = {};
    if (!actual) e.actual = 'Completá este campo';
    if (nueva.length < CLAVE_MIN) e.nueva = `Usá al menos ${CLAVE_MIN} caracteres`;
    if (repetir !== nueva) e.repetir = 'Las contraseñas no coinciden';
    setErroresClave(e);
    if (Object.keys(e).length) return;
    setGuardandoClave(true);
    const r = await cambiarClave(actual, nueva);
    setGuardandoClave(false);
    if (!r.ok) {
      setErroresClave({ [r.campo === 'nueva' ? 'nueva' : 'actual']: r.error });
      return;
    }
    setHojaClave(false);
    setActual('');
    setNueva('');
    setRepetir('');
    void avisar({ titulo: 'Contraseña cambiada', mensaje: 'La próxima vez entrá con la contraseña nueva.', tipo: 'exito' });
  }

  async function cerrarSesion() {
    const ok = await confirmar({ titulo: '¿Cerrar sesión?', mensaje: 'Tus datos quedan guardados en este teléfono.', icono: 'log-out-outline', textoAceptar: 'Cerrar sesión' });
    if (ok) await salir();
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Ajustes" subtitulo="Tu cuenta y tus datos" />} barra="ajustes">
      <Aparece>
        <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
          <View style={estilos.perfil}>
            <Avatar nombre={usuario?.nombre ?? '?'} tamano={64} resaltado />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={estilos.nombre}>{usuario?.nombre}</Text>
              <Text style={estilos.gris}>
                @{usuario?.usuario}
                {usuario?.telefono ? ` · ${usuario.telefono}` : ''}
              </Text>
              <Insignia texto={nombreRol} tono="marca" icono={usuario?.rol === 'organizador' ? 'briefcase' : 'person'} />
            </View>
          </View>
          <Separador />
          <OpcionHoja
            icono="person-circle"
            texto="Editar mis datos"
            detalle="Nombre y celular"
            onPress={() => {
              setErroresPerfil({});
              setPerfil({ nombre: usuario?.nombre ?? '', telefono: usuario?.telefono ?? '' });
            }}
          />
          <OpcionHoja icono="key" texto="Cambiar contraseña" detalle={`Mínimo ${CLAVE_MIN} caracteres`} onPress={() => { setErroresClave({}); setHojaClave(true); }} />
          <OpcionHoja icono="log-out" texto="Cerrar sesión" peligro onPress={cerrarSesion} />
        </Hoja>
      </Aparece>

      {puede('respaldo') ? (
        <Aparece indice={1}>
          <Hoja relleno={espacios.m}>
            <OpcionHoja icono="people" texto="Personas" detalle="Puntualidad de cada participante" onPress={() => router.push('/personas')} />
            <Separador />
            <OpcionHoja icono="cloud-download" texto="Respaldo de datos" detalle="Guardar o restaurar un archivo" onPress={() => router.push('/respaldo')} />
          </Hoja>
        </Aparece>
      ) : null}

      <Aparece indice={2}>
        <Hoja relleno={espacios.l} style={{ gap: 6 }}>
          <TituloSeccion titulo="Acerca de" />
          <Text style={estilos.gris}>
            PasanakuYa {Constants.expoConfig?.version ?? ''} · Funciona sin internet. Los datos se guardan solo en este teléfono; los avisos se mandan por WhatsApp.
          </Text>
        </Hoja>
      </Aparece>

      <HojaApp visible={!!perfil} titulo="Mis datos" subtitulo="Se usan en los comprobantes" onCerrar={() => setPerfil(null)}>
        {perfil ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Campo etiqueta="Nombre completo" icono="person" value={perfil.nombre} onChangeText={(t) => setPerfil({ ...perfil, nombre: t })} error={erroresPerfil.nombre} maxLength={60} />
            <Campo etiqueta="Celular (opcional)" icono="call" placeholder="71234567" keyboardType="phone-pad" value={perfil.telefono} onChangeText={(t) => setPerfil({ ...perfil, telefono: t })} error={erroresPerfil.telefono} />
            <BotonDegradado texto="Guardar" icono="checkmark" onPress={guardarDatos} cargando={guardandoPerfil} />
          </View>
        ) : null}
      </HojaApp>

      <HojaApp visible={hojaClave} titulo="Cambiar contraseña" subtitulo={`Mínimo ${CLAVE_MIN} caracteres`} onCerrar={() => setHojaClave(false)}>
        <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
          <Campo etiqueta="Contraseña actual" icono="lock-closed" placeholder="Tu contraseña" value={actual} onChangeText={setActual} error={erroresClave.actual} secreto />
          <Campo etiqueta="Contraseña nueva" icono="key" placeholder="Nueva contraseña" value={nueva} onChangeText={setNueva} error={erroresClave.nueva} secreto />
          <Campo etiqueta="Repetí la contraseña nueva" icono="key" placeholder="Repetir" value={repetir} onChangeText={setRepetir} error={erroresClave.repetir} secreto />
          <BotonDegradado texto="Cambiar contraseña" icono="checkmark" onPress={guardarClave} cargando={guardandoClave} />
        </View>
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  perfil: { flexDirection: 'row', alignItems: 'center', gap: espacios.l },
  nombre: { fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta },
  gris: { color: neutros.gris, fontSize: 13.5, lineHeight: 19 },
});
