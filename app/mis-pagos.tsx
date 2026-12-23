import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { DatoChip } from '../src/components/pasanaku';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, Cargando, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Separador, TituloSeccion } from '../src/components/ui';
import { useCarga } from '../src/components/useCarga';
import { misPagos } from '../src/db/consultas';
import { fechaMedia } from '../src/lib/fechas';
import { formatearMonto } from '../src/lib/format';
import { esPuntual, redondear, textoMetodo } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

/** Mis pagos: los aportes del participante con su comprobante. */
export default function MisPagos() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(() => misPagos(db, usuario!.id));

  const total = redondear((datos ?? []).reduce((s, p) => s + p.monto, 0));
  const aTiempo = (datos ?? []).filter((p) => esPuntual(p.fecha, p.fecha_limite)).length;

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Mis pagos" subtitulo="Tus aportes y comprobantes" />} barra="mis-pagos" refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}>
      {error ? (
        <Aviso titulo="No se pudo cargar" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : datos.length === 0 ? (
        <Aviso titulo="Todavía no hay pagos" mensaje="Cuando el organizador registre tu aporte, aparece acá con su comprobante." imagen={imagenes.vacios.comprobantes} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View style={estilos.chips}>
                <DatoChip icono="wallet" etiqueta="Total aportado" valor={formatearMonto(total)} />
                <DatoChip icono="ribbon" etiqueta="A tiempo" valor={`${aTiempo} de ${datos.length}`} tono={aTiempo === datos.length ? 'exito' : undefined} />
              </View>
            </Hoja>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Comprobantes" subtitulo="Toca uno para compartirlo" />
            <Hoja relleno={espacios.m}>
              {datos.map((p, i) => {
                const ok = esPuntual(p.fecha, p.fecha_limite);
                return (
                  <View key={p.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => router.push(`/comprobante/${p.id}`)} accessibilityLabel={`${p.grupo}, ronda ${p.ronda}, ${formatearMonto(p.monto)}`} style={estilos.fila}>
                      <View style={estilos.icono}>
                        <Text style={estilos.iconoTexto}>{p.ronda}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {p.grupo}
                        </Text>
                        <Text style={estilos.detalle} numberOfLines={1}>
                          Ronda {p.ronda} · {fechaMedia(p.fecha)} · {textoMetodo(p.metodo)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text style={estilos.monto}>{formatearMonto(p.monto)}</Text>
                        <Insignia texto={ok ? 'A tiempo' : 'Tarde'} tono={ok ? 'exito' : 'aviso'} />
                      </View>
                    </Pulsa>
                  </View>
                );
              })}
            </Hoja>
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', gap: espacios.s },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s, minHeight: 60 },
  icono: { width: 40, height: 40, borderRadius: radios.boton, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  iconoTexto: { fontFamily: fuentes.extra, color: colores.secundario, fontSize: 16 },
  nombre: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  monto: { fontSize: 14.5, fontFamily: fuentes.extra, color: colores.secundario },
});
