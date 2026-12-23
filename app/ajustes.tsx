import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { AvatarUsuario } from '../src/components/AvatarUsuario';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, EncabezadoApp, Hoja, HojaApp, Insignia, OpcionHoja, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { useAvisos } from '../src/components/useAvisos';
import { COLORES_AVATAR, guardarAvatarTexto, ICONOS_AVATAR, leerAvatar, type Avatar } from '../src/lib/avatar';
import { OPCIONES_TEXTO } from '../src/lib/preferencias';
import { usePreferencias } from '../src/preferencias';
import { colores } from '../src/theme';
import { CLAVE_MIN } from '../src/lib/roles';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

/** Ajustes: perfil, contraseña, respaldo (organizador), acerca de y cerrar sesión. */
export default function Ajustes() {
  const { usuario, nombreRol, salir, cambiarClave, guardarPerfil, cambiarAvatar, puede } = useSesion();
  const { avisar, confirmar, toast } = useDialogos();
  const { prefs } = usePreferencias();
  const { sinLeer } = useAvisos();
  const [hojaAvatar, setHojaAvatar] = useState<Avatar | null>(null);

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

  async function guardarElAvatar(a: Avatar | null) {
    await cambiarAvatar(a ? guardarAvatarTexto(a) : null);
    setHojaAvatar(null);
    toast({ texto: a ? 'Avatar actualizado' : 'Volviste a tu inicial', icono: 'happy' });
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
            <Pulsa onPress={() => setHojaAvatar(leerAvatar(usuario?.avatar) ?? { icono: 'person', color: COLORES_AVATAR[0] })} accessibilityLabel="Cambiar avatar">
              <AvatarUsuario nombre={usuario?.nombre ?? '?'} avatar={usuario?.avatar} tamano={72} borde={false} />
              <View style={estilos.lapiz}>
                <Ionicons name="pencil" size={13} color={colores.blanco} />
              </View>
            </Pulsa>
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
          <OpcionHoja icono="happy" texto="Cambiar avatar" detalle="Ícono y color" onPress={() => setHojaAvatar(leerAvatar(usuario?.avatar) ?? { icono: 'person', color: COLORES_AVATAR[0] })} />
        </Hoja>
      </Aparece>

      <Aparece indice={1} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Tu actividad" />
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="notifications" texto="Avisos" detalle={sinLeer ? `${sinLeer} sin leer` : 'Todo leído'} onPress={() => router.push('/notificaciones')} derecha={sinLeer ? <Insignia texto={String(sinLeer)} tono="peligro" /> : undefined} />
          <Separador />
          <OpcionHoja icono="stats-chart" texto="Estadísticas" detalle={usuario?.rol === 'organizador' ? 'Puntualidad, rondas y cobros' : 'Tu ahorro y tu puntualidad'} onPress={() => router.push('/estadisticas')} />
          <Separador />
          <OpcionHoja icono="time" texto="Historial" detalle="Aportes y pozos" onPress={() => router.push('/historial')} />
          {puede('respaldo') ? (
            <>
              <Separador />
              <OpcionHoja icono="people" texto="Personas" detalle="Puntualidad de cada participante" onPress={() => router.push('/personas')} />
              <Separador />
              <OpcionHoja icono="cloud-download" texto="Respaldo de datos" detalle="Guardar o restaurar un archivo" onPress={() => router.push('/respaldo')} />
            </>
          ) : null}
        </Hoja>
      </Aparece>

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Preferencias y seguridad" />
        <Hoja relleno={espacios.m}>
          <OpcionHoja
            icono="options"
            texto="Preferencias"
            detalle={`Recordatorios ${prefs.notificaciones ? `${prefs.diasAviso} ${prefs.diasAviso === 1 ? 'día' : 'días'} antes` : 'apagados'} · letra ${OPCIONES_TEXTO.find((o) => o.valor === prefs.texto)?.texto.toLowerCase()}`}
            onPress={() => router.push('/preferencias')}
          />
          <Separador />
          <OpcionHoja icono="key" texto="Cambiar contraseña" detalle={`Mínimo ${CLAVE_MIN} caracteres`} onPress={() => { setErroresClave({}); setHojaClave(true); }} />
          <Separador />
          <OpcionHoja icono="log-out" texto="Cerrar sesión" peligro onPress={cerrarSesion} />
        </Hoja>
      </Aparece>

      <Aparece indice={3} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Ayuda" />
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="help-buoy" texto="Centro de ayuda" detalle="Preguntas frecuentes" onPress={() => router.push('/ayuda')} />
          <Separador />
          <OpcionHoja icono="chatbubbles" texto={usuario?.rol === 'organizador' ? 'Reclamos de participantes' : 'Mis reclamos'} detalle="Con seguimiento del estado" onPress={() => router.push('/reclamos')} />
          <Separador />
          <OpcionHoja icono="document-text" texto="Términos y privacidad" detalle={`Acerca de · versión ${Constants.expoConfig?.version ?? ''}`} onPress={() => router.push('/legal')} />
        </Hoja>
        <Text style={estilos.pie}>PasanakuYa {Constants.expoConfig?.version ?? ''} · Funciona sin internet. Los datos se guardan solo en este teléfono.</Text>
      </Aparece>

      <HojaApp visible={!!hojaAvatar} titulo="Tu avatar" subtitulo="Elegí un ícono y un color" onCerrar={() => setHojaAvatar(null)}>
        {hojaAvatar ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <View style={{ alignItems: 'center' }}>
              <AvatarUsuario nombre={usuario?.nombre ?? '?'} avatar={guardarAvatarTexto(hojaAvatar)} tamano={84} borde={false} />
            </View>
            <View style={estilos.rejilla} accessibilityRole="radiogroup" accessibilityLabel="Ícono">
              {ICONOS_AVATAR.map((i) => (
                <Pulsa key={i} onPress={() => setHojaAvatar({ ...hojaAvatar, icono: i })} accessibilityRole="radio" accessibilityLabel={`Ícono ${i}`} accessibilityState={{ selected: hojaAvatar.icono === i }} style={[estilos.opcionIcono, hojaAvatar.icono === i && { borderColor: hojaAvatar.color, backgroundColor: colores.crema }]}>
                  <Ionicons name={i} size={24} color={hojaAvatar.icono === i ? hojaAvatar.color : neutros.gris} />
                </Pulsa>
              ))}
            </View>
            <View style={estilos.rejilla} accessibilityRole="radiogroup" accessibilityLabel="Color">
              {COLORES_AVATAR.map((c) => (
                <Pulsa key={c} onPress={() => setHojaAvatar({ ...hojaAvatar, color: c })} accessibilityRole="radio" accessibilityLabel={`Color ${c}`} accessibilityState={{ selected: hojaAvatar.color === c }} style={[estilos.color, { backgroundColor: c }, hojaAvatar.color === c && estilos.colorElegido]}>
                  {hojaAvatar.color === c ? <Ionicons name="checkmark" size={18} color={colores.blanco} /> : null}
                </Pulsa>
              ))}
            </View>
            <BotonDegradado texto="Guardar avatar" icono="checkmark" onPress={() => void guardarElAvatar(hojaAvatar)} />
            {usuario?.avatar ? <BotonDegradado texto="Usar mi inicial" icono="text" variante="contorno" onPress={() => void guardarElAvatar(null)} /> : null}
          </View>
        ) : null}
      </HojaApp>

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
  lapiz: { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colores.secundario, borderWidth: 2, borderColor: neutros.blanco, alignItems: 'center', justifyContent: 'center' },
  pie: { textAlign: 'center', fontSize: 12.5, color: neutros.gris, lineHeight: 18, paddingHorizontal: espacios.l },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.s, justifyContent: 'center' },
  opcionIcono: { width: 52, height: 52, borderRadius: radios.icono, borderWidth: 2, borderColor: neutros.linea, alignItems: 'center', justifyContent: 'center' },
  color: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  colorElegido: { borderWidth: 3, borderColor: neutros.blanco, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
});
