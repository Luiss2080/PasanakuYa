import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BarraAvance, Cargando, Chips, Contador, EncabezadoApp, GraficoBarras, GraficoDona, Hoja, IconoMarca, Pantalla, TituloSeccion } from '../src/components/ui';
import { useCarga, volver } from '../src/components/useCarga';
import { listarGrupos, misPagos, misPasanakus, resumenDe, type DatosGrupo } from '../src/db/consultas';
import { movimientosParticipante } from '../src/db/extras';
import { acumulado, aportesPorRonda, porcionesPuntualidad, porMes } from '../src/lib/estadisticas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { puntualidad, redondear } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

const corto = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n)));

/** Estadísticas con gráficos: puntualidad, recaudado por ronda y por mes (organizador) o ahorro (participante). */
export default function Estadisticas() {
  const { usuario } = useSesion();
  return usuario?.rol === 'participante' ? <DelParticipante usuarioId={usuario.id} /> : <DelOrganizador usuarioId={usuario?.id ?? 0} />;
}

function Dato({ icono, valor, texto, variante = 'marca', formato }: { icono: keyof typeof Ionicons.glyphMap; valor: number; texto: string; variante?: 'marca' | 'oscuro'; formato?: (n: number) => string }) {
  return (
    <View style={estilos.dato}>
      <IconoMarca icono={icono} tamano={46} variante={variante} />
      <View style={{ flex: 1 }}>
        <Contador valor={valor} formato={formato} style={estilos.datoValor} numberOfLines={1} adjustsFontSizeToFit />
        <Text style={estilos.datoTexto} numberOfLines={1}>
          {texto}
        </Text>
      </View>
    </View>
  );
}

const enteros = (n: number) => String(Math.round(n));
const porciento = (n: number) => `${Math.round(n)} %`;

/** Lo exigible hasta hoy: cada participante en cada ronda ya vencida o en curso. */
function itemsPuntualidad(g: DatosGrupo, hoy: string) {
  const items: { fechaLimite: string; fechaPago: string | null }[] = [];
  const enCurso = g.rondas.find((r) => !r.entregada_en);
  for (const r of g.rondas) {
    if (r.fecha > hoy && r.id !== enCurso?.id) continue;
    for (const p of g.participantes) items.push({ fechaLimite: r.fecha, fechaPago: g.aportes.find((a) => a.ronda_id === r.id && a.participante_id === p.id)?.fecha ?? null });
  }
  return items;
}

function DelOrganizador({ usuarioId }: { usuarioId: number }) {
  const db = useSQLiteContext();
  const hoy = hoyISO();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => (await listarGrupos(db, usuarioId)).map((g) => ({ ...g, resumen: resumenDe(g) })));
  const [elegido, setElegido] = useState<number | null>(null);

  const conRondas = (datos ?? []).filter((g) => g.rondas.length);
  const grupo = conRondas.find((g) => g.grupo.id === elegido) ?? conRondas[0];
  const recaudado = redondear((datos ?? []).reduce((s, g) => s + g.resumen.recaudadoTotal, 0));
  const entregado = redondear((datos ?? []).reduce((s, g) => s + g.rondas.reduce((t, r) => t + (r.monto_entregado ?? 0), 0), 0));
  const pozos = (datos ?? []).reduce((s, g) => s + g.resumen.entregadas, 0);
  const atrasado = redondear((datos ?? []).reduce((s, g) => s + g.resumen.deudaVencida, 0));
  const p = puntualidad((datos ?? []).flatMap((g) => itemsPuntualidad(g, hoy)), hoy);
  const meses = porMes((datos ?? []).flatMap((g) => g.aportes.map((a) => ({ fecha: a.fecha, monto: a.monto })))).slice(-6);

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo="Estadísticas" subtitulo="Cómo van tus pasanakus" onAtras={volver(router)} />}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intentá de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando filas={4} />
      ) : !datos.length ? (
        <Aviso titulo="Todavía no hay datos" mensaje="Creá un pasanaku y registrá aportes para ver tus estadísticas." imagen={imagenes.vacios.pasanakus} accion="Crear pasanaku" onAccion={() => router.push('/pasanaku-form')} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.s }}>
              <Text style={estilos.etiqueta}>Cobrado en todos tus pasanakus</Text>
              <Contador valor={recaudado} style={estilos.grande} numberOfLines={1} adjustsFontSizeToFit />
              <Text style={estilos.gris}>
                {pozos} {pozos === 1 ? 'pozo entregado' : 'pozos entregados'} · {datos.length} {datos.length === 1 ? 'pasanaku' : 'pasanakus'}
              </Text>
            </Hoja>
          </Aparece>

          <Aparece indice={1}>
            <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
              <View style={estilos.filaDatos}>
                <Dato icono="trophy" valor={entregado} texto="entregado en pozos" />
                <Dato icono="alert-circle" valor={atrasado} texto="atrasado" variante="oscuro" />
              </View>
              <View style={estilos.filaDatos}>
                <Dato icono="ribbon" valor={p.porcentaje ?? 0} formato={porciento} texto="puntualidad" variante="oscuro" />
                <Dato icono="checkmark-done" valor={p.aTiempo + p.atrasados} formato={enteros} texto="aportes pagados" />
              </View>
            </Hoja>
          </Aparece>

          <Aparece indice={2} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Puntualidad" subtitulo={`Calificación general: ${p.calificacion}`} />
            <Hoja relleno={espacios.l}>
              {porcionesPuntualidad(p).length ? <GraficoDona porciones={porcionesPuntualidad(p)} centro={p.porcentaje != null ? `${p.porcentaje} %` : '—'} subCentro="a tiempo" /> : <Text style={estilos.gris}>Todavía no hay aportes para evaluar.</Text>}
            </Hoja>
          </Aparece>

          {grupo ? (
            <Aparece indice={3} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Recaudado por ronda" subtitulo={`Pozo de ${formatearMonto(grupo.resumen.pozo)} por ronda`} />
              <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
                {conRondas.length > 1 ? <Chips etiqueta="Elegir pasanaku" valor={grupo.grupo.id} onCambiar={setElegido} opciones={conRondas.map((g) => ({ valor: g.grupo.id, texto: g.grupo.nombre }))} /> : null}
                <GraficoBarras
                  key={grupo.grupo.id}
                  etiqueta={`Recaudado por ronda en ${grupo.grupo.nombre}`}
                  barras={aportesPorRonda(
                    grupo.rondas.map((r) => ({ id: r.id, numero: r.numero, entregadaEn: r.entregada_en })),
                    grupo.aportes.map((a) => ({ rondaId: a.ronda_id, monto: a.monto })),
                    grupo.resumen.pozo,
                    grupo.resumen.actual?.id ?? null,
                  ).slice(0, 12)}
                  formato={corto}
                />
                <Text style={estilos.nota}>La barra violeta es la ronda en curso; el fondo punteado, el pozo completo.</Text>
              </Hoja>
            </Aparece>
          ) : null}

          {meses.length ? (
            <Aparece indice={4} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Cobrado por mes" subtitulo="Últimos meses" />
              <Hoja relleno={espacios.l}>
                <GraficoBarras etiqueta="Cobrado por mes" barras={meses.map((m, i) => ({ ...m, resaltada: i === meses.length - 1 }))} formato={corto} />
              </Hoja>
            </Aparece>
          ) : null}

          <Aparece indice={5} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Avance de cada pasanaku" subtitulo="Pozos entregados" />
            <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
              {datos.map((g, i) => (
                <View key={g.grupo.id} style={{ gap: 6 }}>
                  <View style={estilos.filaAvance}>
                    <Text style={estilos.nombre} numberOfLines={1}>
                      {g.grupo.nombre}
                    </Text>
                    <Text style={estilos.gris}>
                      {g.resumen.entregadas} de {g.resumen.rondas || '—'}
                    </Text>
                  </View>
                  <BarraAvance valor={g.resumen.progreso} demora={i * 120} color={g.resumen.estado === 'terminado' ? colores.exito : colores.secundario} />
                </View>
              ))}
            </Hoja>
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

function DelParticipante({ usuarioId }: { usuarioId: number }) {
  const db = useSQLiteContext();
  const hoy = hoyISO();
  const { datos, error, recargar, refrescar, refrescando } = useCarga(async () => {
    const [mios, pagos, movs] = [await misPasanakus(db, usuarioId), await misPagos(db, usuarioId), await movimientosParticipante(db, usuarioId)];
    return { mios, pagos, recibido: redondear(movs.filter((m) => m.tipo === 'entrega').reduce((s, m) => s + m.monto, 0)) };
  });

  const pagado = redondear((datos?.pagos ?? []).reduce((s, x) => s + x.monto, 0));
  const debo = redondear((datos?.mios ?? []).reduce((s, m) => s + m.vista.debo, 0));
  const p = puntualidad(
    (datos?.mios ?? []).flatMap((m) => m.vista.calendario.filter((c) => c.fecha <= hoy || c.miEstado !== 'pendiente').map((c) => ({ fechaLimite: c.fecha, fechaPago: c.miEstado === 'a_tiempo' ? c.fecha : c.miEstado === 'atrasado' ? '9999-12-31' : null }))),
    hoy,
  );
  const ahorro = acumulado(porMes((datos?.pagos ?? []).map((x) => ({ fecha: x.fecha, monto: x.monto })))).slice(-6);

  return (
    <Pantalla
      encabezado={<EncabezadoApp titulo="Mis estadísticas" subtitulo="Tu ahorro y tu puntualidad" onAtras={volver(router)} />}
      refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} tintColor={colores.secundario} />}
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intentá de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={recargar} />
      ) : !datos ? (
        <Cargando filas={4} />
      ) : !datos.mios.length ? (
        <Aviso titulo="Todavía no hay datos" mensaje="Cuando estés en un pasanaku vas a ver acá tu ahorro." imagen={imagenes.vacios.aportes} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.s }}>
              <Text style={estilos.etiqueta}>Ahorraste en tus pasanakus</Text>
              <Contador valor={pagado} style={estilos.grande} numberOfLines={1} adjustsFontSizeToFit />
              <Text style={estilos.gris}>
                {datos.pagos.length} {datos.pagos.length === 1 ? 'aporte' : 'aportes'} · recibiste {formatearMonto(datos.recibido)}
              </Text>
            </Hoja>
          </Aparece>
          <Aparece indice={1}>
            <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
              <View style={estilos.filaDatos}>
                <Dato icono="gift" valor={datos.recibido} texto="recibido en pozos" />
                <Dato icono="alert-circle" valor={debo} texto="debés hoy" variante="oscuro" />
              </View>
            </Hoja>
          </Aparece>
          <Aparece indice={2} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Tu puntualidad" subtitulo={p.calificacion} />
            <Hoja relleno={espacios.l}>
              {porcionesPuntualidad(p).length ? <GraficoDona porciones={porcionesPuntualidad(p)} centro={p.porcentaje != null ? `${p.porcentaje} %` : '—'} subCentro="a tiempo" /> : <Text style={estilos.gris}>Todavía no hay rondas para evaluar.</Text>}
            </Hoja>
          </Aparece>
          {ahorro.length ? (
            <Aparece indice={3} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Ahorro acumulado" subtitulo="Lo que pusiste, mes a mes" />
              <Hoja relleno={espacios.l}>
                <GraficoBarras etiqueta="Ahorro acumulado por mes" barras={ahorro.map((m, i) => ({ ...m, resaltada: i === ahorro.length - 1 }))} formato={corto} />
              </Hoja>
            </Aparece>
          ) : null}
          <Aparece indice={4} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Por pasanaku" subtitulo="Pagado de tu total" />
            <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
              {datos.mios.map((m, i) => {
                const total = m.vista.yo.cuota * m.vista.calendario.length;
                return (
                  <View key={m.participanteId} style={{ gap: 6 }}>
                    <View style={estilos.filaAvance}>
                      <Text style={estilos.nombre} numberOfLines={1}>
                        {m.datos.grupo.nombre}
                      </Text>
                      <Text style={estilos.gris}>
                        {formatearMonto(m.vista.pagado)} de {formatearMonto(total)}
                      </Text>
                    </View>
                    <BarraAvance valor={total ? m.vista.pagado / total : 0} demora={i * 120} />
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
  etiqueta: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  grande: { fontSize: 38, fontFamily: fuentes.extra, color: colores.secundario, letterSpacing: -1 },
  gris: { fontSize: 13.5, color: neutros.gris },
  nota: { fontSize: 12.5, color: neutros.gris, lineHeight: 17 },
  filaDatos: { flexDirection: 'row', gap: espacios.m },
  dato: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  datoValor: { fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta },
  datoTexto: { fontSize: 12.5, color: neutros.gris },
  filaAvance: { flexDirection: 'row', justifyContent: 'space-between', gap: espacios.m },
  nombre: { flex: 1, fontSize: 14.5, fontFamily: fuentes.extra, color: neutros.tinta },
});
