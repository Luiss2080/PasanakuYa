import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { useSesion } from '../src/auth';
import { TarjetaPasanaku } from '../src/components/pasanaku';
import { Aparece, Aviso, BotonRedondo, Buscador, Cargando, Chips, EncabezadoApp, Hoja, Pantalla, Rejilla, useDialogos } from '../src/components/ui';
import { useCarga } from '../src/components/useCarga';
import { useTramos, VerMas } from '../src/components/useTramos';
import { listarGrupos, resumenDe } from '../src/db/consultas';
import { alternarFavorito, listarFavoritos } from '../src/db/extras';
import type { EstadoGrupo } from '../src/lib/pasanaku';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';

type Filtro = 'todos' | 'favoritos' | EstadoGrupo;
type Orden = 'estado' | 'nombre' | 'pozo' | 'nuevos';

const ORDENES: { valor: Orden; texto: string; icono: 'flag' | 'text' | 'cash' | 'sparkles' }[] = [
  { valor: 'estado', texto: 'Por estado (en curso primero)', icono: 'flag' },
  { valor: 'nombre', texto: 'Por nombre (A-Z)', icono: 'text' },
  { valor: 'pozo', texto: 'Pozo más grande primero', icono: 'cash' },
  { valor: 'nuevos', texto: 'Más nuevos primero', icono: 'sparkles' },
];

const sinTildes = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Lista de pasanakus del organizador con buscador y filtro por estado. */
export default function Pasanakus() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [ordenElegido, setOrden] = useState<Orden>('estado');
  const { opciones, toast } = useDialogos();
  const {
    datos: todo,
    error,
    recargar,
    refrescar,
    refrescando,
  } = useCarga(async () => ({
    grupos: (await listarGrupos(db, usuario!.id)).map((g) => ({ ...g, resumen: resumenDe(g) })),
    favoritos: await listarFavoritos(db, usuario!.id),
  }));
  const datos = todo?.grupos;
  const favoritos = todo?.favoritos ?? [];

  const contar = (e: EstadoGrupo) => datos?.filter((g) => g.resumen.estado === e).length ?? 0;
  const orden: Record<EstadoGrupo, number> = { en_curso: 0, por_iniciar: 1, terminado: 2 };
  const visibles = (datos ?? [])
    .filter(
      (g) =>
        filtro === 'todos' ||
        (filtro === 'favoritos' ? favoritos.includes(g.grupo.id) : g.resumen.estado === filtro),
    )
    .filter(
      (g) =>
        !busqueda.trim() ||
        sinTildes(`${g.grupo.nombre} ${g.grupo.descripcion ?? ''}`).includes(
          sinTildes(busqueda.trim()),
        ),
    )
    .sort((a, b) =>
      ordenElegido === 'nombre'
        ? a.grupo.nombre.localeCompare(b.grupo.nombre)
        : ordenElegido === 'pozo'
          ? b.resumen.pozo - a.resumen.pozo
          : ordenElegido === 'nuevos'
            ? b.grupo.id - a.grupo.id
            : orden[a.resumen.estado] - orden[b.resumen.estado] || b.grupo.id - a.grupo.id,
    );
  const { visibles: filas, quedan, verMas } = useTramos(visibles, `${busqueda}|${filtro}|${ordenElegido}`);

  async function favorito(id: number) {
    const ahora = await alternarFavorito(db, usuario!.id, id);
    toast({
      texto: ahora ? 'Agregado a favoritos' : 'Quitado de favoritos',
      icono: ahora ? 'star' : 'star-outline',
      accion: 'Deshacer',
      onAccion: () => void alternarFavorito(db, usuario!.id, id).then(recargar),
    });
    void recargar();
  }

  const menuOrden = () =>
    opciones(
      'Ordenar pasanakus',
      ORDENES.map((o) => ({
        icono: o.icono,
        texto: o.texto,
        elegida: ordenElegido === o.valor,
        onPress: () => setOrden(o.valor),
      })),
    );

  return (
    <Pantalla
      alFinal={verMas}
      encabezado={
        <EncabezadoApp
          titulo="Pasanakus"
          subtitulo={
            datos ? `${datos.length} en total · ${contar('en_curso')} en curso` : 'Cargando…'
          }
          acciones={
            <>
              <BotonRedondo icono="swap-vertical" etiqueta="Ordenar" onPress={menuOrden} />
              <BotonRedondo
                icono="add"
                etiqueta="Nuevo pasanaku"
                onPress={() => router.push('/pasanaku-form')}
              />
            </>
          }
        />
      }
      barra="pasanakus"
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={refrescar}
          tintColor={colores.secundario}
        />
      }
    >
      <Aparece>
        <Hoja className="gap-[12px]">
          <Buscador valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar por nombre" />
          <Chips<Filtro>
            etiqueta="Filtrar por estado"
            valor={filtro}
            onCambiar={setFiltro}
            opciones={[
              { valor: 'todos', texto: 'Todos', contador: datos?.length },
              { valor: 'favoritos', texto: 'Favoritos', icono: 'star', contador: favoritos.length },
              { valor: 'en_curso', texto: 'En curso', contador: contar('en_curso') },
              { valor: 'por_iniciar', texto: 'Por iniciar', contador: contar('por_iniciar') },
              { valor: 'terminado', texto: 'Terminados', contador: contar('terminado') },
            ]}
          />
        </Hoja>
      </Aparece>
      {error ? (
        <Aviso
          titulo="No se pudo cargar"
          mensaje="Intenta de nuevo."
          icono="alert-circle-outline"
          accion="Reintentar"
          onAccion={recargar}
        />
      ) : !datos ? (
        <Cargando />
      ) : datos.length === 0 ? (
        <Aviso
          titulo="Todavía no hay pasanakus"
          mensaje="Crea el primero: nombre, aporte, frecuencia y fecha de inicio."
          imagen={imagenes.vacios.pasanakus}
          accion="Crear pasanaku"
          iconoAccion="add-circle-outline"
          onAccion={() => router.push('/pasanaku-form')}
        />
      ) : visibles.length === 0 && filtro === 'favoritos' && !busqueda.trim() ? (
        <Aviso
          titulo="Sin favoritos todavía"
          mensaje="Toca la estrella de un pasanaku para tenerlo a mano."
          imagen={imagenes.vacios.favoritos}
          accion="Ver todos"
          onAccion={() => setFiltro('todos')}
        />
      ) : visibles.length === 0 ? (
        <Aviso
          titulo="Sin resultados"
          mensaje="No hay pasanakus con ese nombre o estado."
          imagen={imagenes.vacios.busqueda}
          accion="Ver todos"
          onAccion={() => {
            setBusqueda('');
            setFiltro('todos');
          }}
        />
      ) : (
        <Rejilla>
          {filas.map((g, i) => (
            <Aparece key={g.grupo.id} indice={Math.min(i + 1, 8)}>
              <TarjetaPasanaku
                nombre={g.grupo.nombre}
                categoria={g.grupo.categoria}
                monto={g.grupo.monto_aporte}
                frecuencia={g.grupo.frecuencia}
                participantes={g.participantes.length}
                resumen={g.resumen}
                onPress={() => router.push(`/pasanaku/${g.grupo.id}`)}
                favorito={favoritos.includes(g.grupo.id)}
                onFavorito={() => void favorito(g.grupo.id)}
              />
            </Aparece>
          ))}
        </Rejilla>
      )}
      <VerMas quedan={quedan} onPress={verMas} />
    </Pantalla>
  );
}
