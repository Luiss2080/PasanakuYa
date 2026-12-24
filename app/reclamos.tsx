import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Cargando, Chips, EncabezadoApp, Hoja, Insignia, Pantalla, Pulsa, Rejilla, useDialogos } from '../src/components/ui';
import { useCarga, volver } from '../src/components/useCarga';
import { usePaleta } from '../src/components/vista';
import { misPasanakus } from '../src/db/consultas';
import { borrarReclamo, cambiarEstadoReclamo, crearReclamo, reclamosDeOrganizador, reclamosDeParticipante, type Reclamo } from '../src/db/extras';
import { ESTADOS_RECLAMO, textoTema, validarReclamo, type EstadoReclamo } from '../src/lib/ayuda';
import { cuando } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { HojaAtenderReclamo, type Atencion } from '../src/components/reclamos/HojaAtenderReclamo';
import { HojaNuevoReclamo, type FormReclamo } from '../src/components/reclamos/HojaNuevoReclamo';
import { PASOS, Seguimiento } from '../src/components/reclamos/Seguimiento';

type Filtro = 'todos' | EstadoReclamo;

/** Reclamos: el participante le escribe al organizador y sigue el estado; el organizador los revisa y responde. */
export default function Reclamos() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { toast, confirmar, opciones } = useDialogos();
  const pal = usePaleta();
  const organizador = usuario?.rol === 'organizador';
  const uid = usuario?.id ?? 0;
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => ({
    reclamos: organizador
      ? await reclamosDeOrganizador(db, uid)
      : await reclamosDeParticipante(db, uid),
    pasanakus: organizador
      ? []
      : (await misPasanakus(db, uid)).map((m) => ({
          id: m.participanteId,
          nombre: m.datos.grupo.nombre,
        })),
  }));
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [form, setForm] = useState<FormReclamo | null>(null);
  const [errores, setErrores] = useState<ReturnType<typeof validarReclamo>>({});
  const [enviando, setEnviando] = useState(false);
  const [atender, setAtender] = useState<Atencion | null>(null);
  const hoy = hoyISO();

  const lista = (datos?.reclamos ?? []).filter((r) => filtro === 'todos' || r.estado === filtro);
  const contar = (e: EstadoReclamo) => (datos?.reclamos ?? []).filter((r) => r.estado === e).length;

  function nuevo() {
    setErrores({});
    setForm({
      participanteId: datos?.pasanakus.length === 1 ? datos.pasanakus[0].id : null,
      tema: '',
      detalle: '',
    });
  }

  async function enviar() {
    if (!form) return;
    const e = validarReclamo(form);
    setErrores(e);
    if (Object.keys(e).length) return;
    setEnviando(true);
    try {
      await crearReclamo(db, uid, form);
      setForm(null);
      toast({ texto: 'Reclamo enviado al organizador', icono: 'paper-plane' });
      void recargar();
    } catch (err) {
      setErrores({ detalle: err instanceof Error ? err.message : 'No se pudo enviar' });
    } finally {
      setEnviando(false);
    }
  }

  async function avanzar(r: Reclamo, nuevoEstado: EstadoReclamo, respuesta = '') {
    try {
      await cambiarEstadoReclamo(db, uid, r.id, nuevoEstado, respuesta);
      setAtender(null);
      toast({
        texto: nuevoEstado === 'resuelto' ? 'Reclamo resuelto y respondido' : 'Marcado en revisión',
        icono: 'checkmark-circle',
      });
      void recargar();
    } catch (err) {
      setAtender((a) =>
        a ? { ...a, error: err instanceof Error ? err.message : 'No se pudo guardar' } : a,
      );
    }
  }

  function menu(r: Reclamo) {
    if (organizador) {
      setAtender({ reclamo: r, respuesta: r.respuesta ?? '' });
      return;
    }
    opciones(textoTema(r.tema), [
      ...(r.estado === 'abierto'
        ? [
            {
              icono: 'trash' as const,
              texto: 'Retirar el reclamo',
              detalle: 'Todavía no se revisó',
              peligro: true,
              onPress: async () => {
                if (
                  await confirmar({
                    titulo: '¿Retirar el reclamo?',
                    mensaje: 'El organizador ya no lo va a ver.',
                    icono: 'trash-outline',
                    textoAceptar: 'Retirar',
                    peligro: true,
                  })
                ) {
                  await borrarReclamo(db, uid, r.id);
                  toast({ texto: 'Reclamo retirado', icono: 'trash' });
                  void recargar();
                }
              },
            },
          ]
        : [
            {
              icono: 'information-circle' as const,
              texto: ESTADOS_RECLAMO[r.estado].texto,
              detalle: 'Ya no se puede retirar',
            },
          ]),
    ]);
  }

  return (
    <Pantalla
      encabezado={
        <EncabezadoApp
          titulo={organizador ? 'Reclamos' : 'Mis reclamos'}
          subtitulo={
            datos
              ? organizador
                ? `${contar('abierto')} sin revisar`
                : 'Sigue el estado de cada uno'
              : 'Cargando…'
          }
          onAtras={volver(router)}
          acciones={
            !organizador ? (
              <BotonRedondo icono="add" etiqueta="Nuevo reclamo" onPress={nuevo} />
            ) : undefined
          }
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={refrescar}
          tintColor={colores.secundario}
        />
      }
    >
      {datos?.reclamos.length ? (
        <Aparece>
          <Hoja>
            <Chips<Filtro>
              etiqueta="Filtrar por estado"
              valor={filtro}
              onCambiar={setFiltro}
              opciones={[
                { valor: 'todos', texto: 'Todos', contador: datos.reclamos.length },
                ...PASOS.map((e) => ({
                  valor: e,
                  texto: ESTADOS_RECLAMO[e].texto,
                  contador: contar(e),
                })),
              ]}
            />
          </Hoja>
        </Aparece>
      ) : null}

      {error ? (
        <Aviso
          titulo="No se pudo cargar"
          mensaje="Intenta de nuevo."
          icono="alert-circle-outline"
          accion="Reintentar"
          onAccion={recargar}
        />
      ) : !datos ? (
        <Cargando filas={3} />
      ) : !lista.length ? (
        <Aviso
          titulo={
            datos.reclamos.length
              ? 'Nada con ese estado'
              : organizador
                ? 'Sin reclamos'
                : 'No mandaste reclamos'
          }
          mensaje={
            organizador
              ? 'Cuando un participante reclame un pago, el monto o su turno, lo vas a ver acá.'
              : '¿Un pago no figura o el monto está mal? Cuéntaselo al organizador.'
          }
          imagen={imagenes.vacios.ayuda}
          accion={!organizador && datos.pasanakus.length ? 'Nuevo reclamo' : undefined}
          iconoAccion="add-circle-outline"
          onAccion={nuevo}
        />
      ) : (
        <Rejilla>
          {lista.map((r, i) => {
            const e = ESTADOS_RECLAMO[r.estado];
            return (
              <Aparece key={r.id} indice={i + 1}>
                <Pulsa
                  onPress={() => menu(r)}
                  accessibilityLabel={`${textoTema(r.tema)}, ${r.grupo}, ${e.texto}`}
                  className="bg-white dark:bg-noche-superficie rounded-tarjeta p-[16px] gap-[12px] shadow-hoja"
                >
                  <View className="flex-row items-start gap-[12px]">
                    <View className="flex-1 gap-[2px]">
                      <Text className="text-[16px] font-extra text-tinta dark:text-noche-tinta">{textoTema(r.tema)}</Text>
                      <Text className="text-[13px] text-gris dark:text-noche-gris">
                        {organizador ? `${r.autor} · ` : ''}
                        {r.grupo} · {cuando(r.creado_en.slice(0, 10), hoy)}
                      </Text>
                    </View>
                    <Insignia
                      texto={e.texto}
                      tono={e.tono}
                      icono={e.icono as keyof typeof Ionicons.glyphMap}
                    />
                  </View>
                  <Text className="text-[14.5px] text-tinta dark:text-noche-tinta leading-[20px]">{r.detalle}</Text>
                  <Seguimiento estado={r.estado} />
                  {r.respuesta ? (
                    <View className="flex-row gap-[8px] bg-crema dark:bg-noche-suave rounded-campo p-[12px]">
                      <Ionicons name="chatbubble-ellipses" size={16} color={pal.marca} />
                      <Text className="flex-1 text-[14px] text-tinta dark:text-noche-tinta leading-[19px]">
                        <Text className="font-extra">Respuesta: </Text>
                        {r.respuesta}
                      </Text>
                    </View>
                  ) : null}
                  {organizador && r.estado !== 'resuelto' ? (
                    <Text className="text-[13.5px] font-extra text-marca dark:text-noche-marca">Toca para atenderlo →</Text>
                  ) : null}
                </Pulsa>
              </Aparece>
            );
          })}
        </Rejilla>
      )}

      <HojaNuevoReclamo form={form} setForm={setForm} errores={errores} enviando={enviando} onEnviar={enviar} pasanakus={datos?.pasanakus ?? []} />
      <HojaAtenderReclamo atender={atender} setAtender={setAtender} onAvanzar={avanzar} />
    </Pantalla>
  );
}
