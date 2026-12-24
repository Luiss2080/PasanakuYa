import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshControl, View } from 'react-native';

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
import { espacios } from '../src/ui/tokens';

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
            <Hoja relleno={espacios.xl} curva className="gap-[12px]">
              <View className="flex-row gap-[8px]">
                <DatoChip icono="wallet" etiqueta="Total aportado" valor={formatearMonto(total)} />
                <DatoChip icono="ribbon" etiqueta="A tiempo" valor={`${aTiempo} de ${datos.length}`} tono={aTiempo === datos.length ? 'exito' : undefined} />
              </View>
            </Hoja>
          </Aparece>
          <Aparece indice={1} className="gap-[12px]">
            <TituloSeccion titulo="Comprobantes" subtitulo="Toca uno para compartirlo" />
            <Hoja relleno={espacios.m}>
              {datos.map((p, i) => {
                const ok = esPuntual(p.fecha, p.fecha_limite);
                return (
                  <View key={p.id}>
                    {i > 0 ? <Separador /> : null}
                    <Pulsa onPress={() => router.push(`/comprobante/${p.id}`)} accessibilityLabel={`${p.grupo}, ronda ${p.ronda}, ${formatearMonto(p.monto)}`} className="flex-row items-center gap-[12px] py-[8px] min-h-[60px]">
                      <View className="w-[40px] h-[40px] rounded-boton bg-crema dark:bg-noche-suave items-center justify-center">
                        <Text className="font-extra text-marca dark:text-noche-marca text-[16px]">{p.ronda}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {p.grupo}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                          Ronda {p.ronda} · {fechaMedia(p.fecha)} · {textoMetodo(p.metodo)}
                        </Text>
                      </View>
                      <View className="items-end gap-[4px]">
                        <Text className="text-[14.5px] font-extra text-marca dark:text-noche-marca">{formatearMonto(p.monto)}</Text>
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
