import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useSesion } from '../../src/auth';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Cargando, EncabezadoApp, FilaDato, Hoja, Insignia, Pantalla, useDialogos } from '../../src/components/ui';
import { useCarga } from '../../src/components/useCarga';
import { anularAporte, aporteEsDe, obtenerAporte } from '../../src/db/consultas';
import { compartirPdf } from '../../src/lib/archivos';
import { abrirWhatsapp } from '../../src/lib/compartir';
import { htmlComprobante } from '../../src/lib/comprobantePdf';
import { fechaMedia } from '../../src/lib/fechas';
import { formatearMonto } from '../../src/lib/format';
import { esPuntual, MENSAJES, textoComprobante, textoMetodo } from '../../src/lib/pasanaku';
import { colores } from '../../src/theme';
import { imagenes } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../../src/ui/tokens';

/** Comprobante del aporte (HU-03): se comparte por WhatsApp o en PDF; el organizador puede anularlo. */
export default function Comprobante() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const aid = Number(id);
  const { avisar, confirmar } = useDialogos();
  const [compartiendo, setCompartiendo] = useState(false);
  const organizador = usuario?.rol === 'organizador';
  const { datos, error, recargar } = useCarga(async () => {
    // Un participante solo puede abrir sus propios comprobantes.
    if (!organizador && !(await aporteEsDe(db, aid, usuario!.id))) return null;
    return obtenerAporte(db, aid);
  });

  if (datos === null) {
    return (
      <Pantalla encabezado={<EncabezadoApp titulo="Comprobante" onAtras={() => router.back()} />}>
        <Aviso titulo="Comprobante no disponible" mensaje="El aporte se anuló o no es tuyo." imagen={imagenes.vacios.comprobantes} accion="Volver" onAccion={() => router.back()} />
      </Pantalla>
    );
  }

  const aTiempo = datos ? esPuntual(datos.fecha, datos.fecha_limite) : true;
  const numero = datos?.comprobante ?? `#${aid}`;

  async function whatsapp() {
    if (!datos) return;
    await abrirWhatsapp(organizador ? datos.telefono : null, textoComprobante({ numero, grupo: datos.grupo, ronda: datos.ronda, participante: datos.participante, monto: datos.monto, fecha: datos.fecha, metodo: datos.metodo, aTiempo, organizador: datos.organizador }));
  }

  async function pdf() {
    if (!datos) return;
    setCompartiendo(true);
    try {
      await compartirPdf(htmlComprobante({ numero, grupo: datos.grupo, ronda: datos.ronda, participante: datos.participante, monto: datos.monto, fecha: datos.fecha, fechaLimite: datos.fecha_limite, metodo: datos.metodo, aTiempo, organizador: datos.organizador, nota: datos.nota }), `Comprobante ${numero}`);
    } catch (e) {
      void avisar({ titulo: 'No se pudo generar el PDF', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
    } finally {
      setCompartiendo(false);
    }
  }

  async function anular() {
    if (!datos) return;
    if (datos.entregada_en) {
      void avisar({ titulo: 'No se puede anular', mensaje: 'El pozo de esa ronda ya se entregó.', tipo: 'aviso' });
      return;
    }
    const ok = await confirmar({ titulo: 'Anular aporte', mensaje: `¿Seguro que quieres anular el aporte de ${datos.participante}? Esta acción no se puede deshacer y el comprobante deja de valer.`, icono: 'trash-outline', textoAceptar: 'Anular', peligro: true });
    if (!ok) return;
    try {
      await anularAporte(db, aid);
      router.back();
    } catch (e) {
      void avisar({ titulo: 'No se pudo anular', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
    }
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Comprobante" subtitulo={numero} onAtras={() => router.back()} />}>
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.s }}>
              <Image source={imagenes.ilustraciones.comprobante} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Text style={estilos.titulo}>Aporte recibido</Text>
              <Text style={estilos.monto}>{formatearMonto(datos.monto)}</Text>
              <View style={{ alignSelf: 'center' }}>
                <Insignia texto={aTiempo ? 'Pagado a tiempo' : 'Pagado fuera de fecha'} tono={aTiempo ? 'exito' : 'aviso'} icono={aTiempo ? 'checkmark-circle' : 'time'} />
              </View>
              <View style={estilos.corte} />
              <FilaDato etiqueta="Pasanaku" valor={datos.grupo} />
              <FilaDato etiqueta="Ronda" valor={String(datos.ronda)} />
              <FilaDato etiqueta="Participante" valor={datos.participante} />
              <FilaDato etiqueta="Fecha de pago" valor={fechaMedia(datos.fecha)} />
              <FilaDato etiqueta="Fecha límite" valor={fechaMedia(datos.fecha_limite)} />
              <FilaDato etiqueta="Método" valor={textoMetodo(datos.metodo)} />
              <FilaDato etiqueta="Recibió" valor={datos.organizador} separador={!!datos.nota} />
              {datos.nota ? <FilaDato etiqueta="Nota" valor={datos.nota} separador={false} /> : null}
              <Text style={estilos.regla}>{MENSAJES.RP04}</Text>
            </Hoja>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <BotonDegradado texto={organizador && datos.telefono ? `Enviar a ${datos.participante.split(' ')[0]} por WhatsApp` : 'Compartir por WhatsApp'} icono="logo-whatsapp" onPress={whatsapp} />
            <BotonDegradado texto="Guardar o compartir PDF" icono="document-outline" variante="contorno" onPress={pdf} cargando={compartiendo} />
            {organizador ? <BotonDegradado texto="Anular aporte" icono="trash-outline" variante="contorno" onPress={anular} /> : null}
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  ilustracion: { width: '100%', height: 130 },
  titulo: { fontSize: 16, fontFamily: fuentes.negrita, color: neutros.gris, textAlign: 'center' },
  monto: { fontSize: 40, fontFamily: fuentes.extra, color: colores.secundario, textAlign: 'center', letterSpacing: -1 },
  corte: { borderBottomWidth: 2, borderStyle: 'dashed', borderColor: neutros.linea, marginVertical: espacios.s },
  regla: { fontSize: 12, color: neutros.gris, textAlign: 'center', marginTop: espacios.s },
});
