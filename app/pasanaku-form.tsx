import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { CampoFecha } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, Cargando, Chips, EncabezadoApp, Hoja, Pantalla, Pulsa, TituloSeccion, useDialogos } from '../src/components/ui';
import { actividadGrupo, actualizarGrupo, cargarGrupo, crearGrupo } from '../src/db/consultas';
import { sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { FRECUENCIAS, REGLAS_SUGERIDAS, validarGrupo, type ErroresGrupo, type Frecuencia } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { CATEGORIAS } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

/** Alta y edición de un pasanaku (F1-T4): nombre, categoría, aporte, frecuencia, inicio, descripción y reglas. */
export default function FormPasanaku() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { avisar } = useDialogos();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editando = id ? Number(id) : null;

  const [cargado, setCargado] = useState(!editando);
  const [bloqueado, setBloqueado] = useState(false);
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState<string>('feria');
  const [monto, setMonto] = useState('');
  const [frecuencia, setFrecuencia] = useState<Frecuencia>('semanal');
  const [inicio, setInicio] = useState(sumarDias(hoyISO(), 7));
  const [descripcion, setDescripcion] = useState('');
  const [reglas, setReglas] = useState('');
  const [errores, setErrores] = useState<ErroresGrupo>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!editando) return;
    (async () => {
      const d = await cargarGrupo(db, editando);
      if (!d) {
        await avisar({ titulo: 'El pasanaku ya no existe', tipo: 'error' });
        router.back();
        return;
      }
      setNombre(d.grupo.nombre);
      setCategoria(d.grupo.categoria);
      setMonto(String(d.grupo.monto_aporte).replace('.', ','));
      setFrecuencia(d.grupo.frecuencia);
      setInicio(d.grupo.fecha_inicio);
      setDescripcion(d.grupo.descripcion ?? '');
      const act = await actividadGrupo(db, editando);
      setBloqueado(act.aportes + act.entregas > 0);
      setCargado(true);
    })();
  }, [db, editando, avisar]);

  async function guardar() {
    const v = validarGrupo({ nombre, monto, fechaInicio: inicio, reglas: editando ? undefined : reglas });
    setErrores(v.errores);
    if (Object.keys(v.errores).length) return;
    setGuardando(true);
    try {
      const datos = { nombre, monto: v.monto, frecuencia, fechaInicio: inicio.trim(), descripcion, categoria };
      if (editando) {
        await actualizarGrupo(db, editando, datos);
        await avisar({ titulo: 'Guardado correctamente.', tipo: 'exito' });
        router.back();
      } else {
        const nuevo = await crearGrupo(db, usuario!.id, { ...datos, reglas });
        await avisar({ titulo: 'Pasanaku creado', mensaje: 'Ahora sumá a los participantes y generá el calendario de turnos.', tipo: 'exito', textoAceptar: 'Sumar participantes' });
        router.replace(`/pasanaku/${nuevo}`);
        router.push(`/participantes/${nuevo}`);
      }
    } catch (e) {
      void avisar({ titulo: 'No se pudo guardar. Intentá de nuevo.', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  const montoNumero = Number(monto.replace(/\./g, '').replace(',', '.'));

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo={editando ? 'Editar pasanaku' : 'Nuevo pasanaku'} subtitulo={editando ? nombre : 'Monto, frecuencia e inicio'} onAtras={() => router.back()} />}
      pie={<BotonDegradado texto={editando ? 'Guardar cambios' : 'Crear pasanaku'} icono="checkmark-circle-outline" onPress={guardar} cargando={guardando} deshabilitado={!cargado} />}
    >
      {!cargado ? (
        <Cargando filas={4} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
              <TituloSeccion titulo="Datos del grupo" />
              <Campo etiqueta="Nombre del pasanaku" icono="albums" placeholder="Por ejemplo, Feria del Sábado" value={nombre} onChangeText={setNombre} error={errores.nombre} maxLength={60} autoCapitalize="sentences" />
              <View style={{ gap: espacios.s }}>
                <Text style={estilos.etiqueta}>Categoría</Text>
                <View style={estilos.categorias} accessibilityRole="radiogroup" accessibilityLabel="Categoría">
                  {CATEGORIAS.map((c) => {
                    const activa = c.valor === categoria;
                    return (
                      <Pulsa key={c.valor} accessibilityRole="radio" accessibilityState={{ selected: activa }} accessibilityLabel={`${c.texto}, ${c.detalle}`} onPress={() => setCategoria(c.valor)} style={[estilos.categoria, activa && estilos.categoriaActiva]}>
                        <Image source={c.imagen} style={estilos.categoriaImagen} accessibilityIgnoresInvertColors />
                        <Text style={[estilos.categoriaTexto, activa && { color: colores.secundario }]}>{c.texto}</Text>
                        <Text style={estilos.categoriaDetalle} numberOfLines={1}>
                          {c.detalle}
                        </Text>
                      </Pulsa>
                    );
                  })}
                </View>
              </View>
              <Campo etiqueta="Descripción (opcional)" icono="chatbubble-ellipses" placeholder="Dónde y cómo se cobra" value={descripcion} onChangeText={setDescripcion} multiline maxLength={200} />
            </Hoja>
          </Aparece>

          <Aparece indice={1}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
              <TituloSeccion titulo="Aporte y calendario" subtitulo={bloqueado ? 'Ya hay aportes: estos datos no se pueden cambiar' : 'Cada participante aporta esto por cupo y por ronda'} />
              <Campo etiqueta="Aporte por ronda" icono="cash" placeholder="200" sufijo="Bs" value={monto} onChangeText={setMonto} error={errores.monto} keyboardType="decimal-pad" editable={!bloqueado} />
              <View style={{ gap: espacios.s }}>
                <Text style={estilos.etiqueta}>Frecuencia</Text>
                <Chips<Frecuencia>
                  etiqueta="Frecuencia"
                  valor={frecuencia}
                  onCambiar={(f) => !bloqueado && setFrecuencia(f)}
                  opciones={FRECUENCIAS.map((f) => ({ valor: f.valor, texto: f.texto, icono: f.valor === 'semanal' ? 'calendar-outline' : f.valor === 'quincenal' ? 'calendar-number-outline' : 'calendar-clear-outline' }))}
                />
                <Text style={estilos.ayuda}>Se paga {FRECUENCIAS.find((f) => f.valor === frecuencia)?.cada}; el día de la ronda cuenta a tiempo.</Text>
              </View>
              {bloqueado ? null : <CampoFecha etiqueta="Fecha de la primera ronda" valor={inicio} onCambiar={setInicio} error={errores.fechaInicio} atajos="futuro" />}
              {montoNumero > 0 ? (
                <View style={estilos.previa}>
                  <Text style={estilos.previaTexto}>Con 10 cupos, el pozo de cada ronda sería de {formatearMonto(montoNumero * 10)}.</Text>
                </View>
              ) : null}
            </Hoja>
          </Aparece>

          {editando ? null : (
            <Aparece indice={2}>
              <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
                <TituloSeccion titulo="Reglas del grupo" subtitulo="Cada participante las acepta; si cambian, se vuelve a pedir" accion="Usar sugeridas" onAccion={() => setReglas(REGLAS_SUGERIDAS)} />
                <Campo etiqueta="Reglas (opcional)" icono="document-text" placeholder="Cuándo se paga, dónde se entrega el pozo…" value={reglas} onChangeText={setReglas} error={errores.reglas} multiline />
              </Hoja>
            </Aparece>
          )}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontSize: 13, fontFamily: fuentes.negrita, color: neutros.tinta, marginLeft: 4 },
  ayuda: { fontSize: 12.5, color: neutros.gris, marginLeft: 4 },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.s },
  categoria: { width: '31%', flexGrow: 1, alignItems: 'center', borderRadius: radios.boton, borderWidth: 1.5, borderColor: neutros.linea, paddingVertical: espacios.s, backgroundColor: neutros.blanco },
  categoriaActiva: { borderColor: colores.primario, backgroundColor: colores.crema },
  categoriaImagen: { width: 54, height: 54 },
  categoriaTexto: { fontSize: 13.5, fontFamily: fuentes.extra, color: neutros.tinta },
  categoriaDetalle: { fontSize: 11, color: neutros.gris },
  previa: { backgroundColor: colores.crema, borderRadius: radios.campo, padding: espacios.m },
  previaTexto: { color: colores.secundario, fontSize: 13.5, fontFamily: fuentes.negrita },
});
