import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion, type CampoSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, EncabezadoApp, Hoja, Pantalla, TituloSeccion } from '../src/components/ui';
import { CLAVE_MIN } from '../src/lib/roles';
import { imagenes } from '../src/ui/imagenes';
import { espacios, neutros } from '../src/ui/tokens';

/** Crear cuenta de organizador: empieza sin pasanakus. */
export default function Registro() {
  const { registrar } = useSesion();
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [telefono, setTelefono] = useState('');
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [errores, setErrores] = useState<Partial<Record<CampoSesion | 'repetir' | 'general', string>>>({});
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    if (clave && repetir !== clave) {
      setErrores({ repetir: 'Las contraseñas no coinciden' });
      return;
    }
    setEnviando(true);
    const r = await registrar({ nombre, usuario, clave, telefono });
    setEnviando(false);
    if (!r.ok) setErrores(r.campo ? { [r.campo]: r.error } : { general: r.error });
  }

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo="Crear cuenta" subtitulo="Para organizar tus pasanakus" imagen={imagenes.cabeceraInicio} onAtras={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />}
    >
      <Aparece>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.l }} curva>
          <TituloSeccion titulo="Tus datos" subtitulo="Quedan guardados solo en este teléfono" />
          <Campo etiqueta="Nombre y apellido" icono="person" placeholder="Por ejemplo, Carmen Quispe" value={nombre} onChangeText={setNombre} error={errores.nombre} autoCapitalize="words" />
          <Campo etiqueta="Celular (opcional)" icono="call" placeholder="71234567" value={telefono} onChangeText={setTelefono} error={errores.telefono} keyboardType="phone-pad" ayuda="Se usa en los comprobantes que compartís" />
          <Campo etiqueta="Usuario" icono="at" placeholder="carmen.q" value={usuario} onChangeText={setUsuario} error={errores.usuario} autoCapitalize="none" ayuda="Sin espacios ni tildes" />
          <Campo etiqueta="Contraseña" icono="lock-closed" placeholder={`Al menos ${CLAVE_MIN} caracteres`} secreto value={clave} onChangeText={setClave} error={errores.clave} />
          <Campo etiqueta="Repetir contraseña" icono="lock-closed" placeholder="Escribila otra vez" secreto value={repetir} onChangeText={setRepetir} error={errores.repetir} onSubmitEditing={enviar} />
          {errores.general ? <Text style={estilos.error}>{errores.general}</Text> : null}
          <BotonDegradado texto="Crear cuenta" icono="person-add-outline" onPress={enviar} cargando={enviando} />
          <View style={estilos.nota}>
            <Text style={estilos.notaTexto}>Los participantes no se registran: vos les das acceso desde su ficha para que vean su turno y sus aportes.</Text>
          </View>
        </Hoja>
      </Aparece>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  error: { color: '#B91C1C', textAlign: 'center' },
  nota: { backgroundColor: neutros.fondoClaro, borderRadius: 16, padding: espacios.m },
  notaTexto: { color: neutros.gris, fontSize: 13, lineHeight: 18 },
});
