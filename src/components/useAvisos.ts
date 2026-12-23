import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';

import { useSesion } from '../auth';
import { calcularAvisos, calcularRecordatorios, sincronizarAvisos } from '../db/extras';
import { sinLeer } from '../lib/avisos';
import { usePreferencias } from '../preferencias';
import { programarRecordatorios } from '../servicios/recordatorios';
import { useCarga } from './useCarga';

/** Recalcula y guarda los avisos de la cuenta al entrar a la pantalla; devuelve la lista y cuántos faltan leer. */
export function useAvisos() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { prefs } = usePreferencias();
  const carga = useCarga(async () => {
    if (!usuario) return [];
    return sincronizarAvisos(db, usuario.id, await calcularAvisos(db, usuario.id, usuario.rol, prefs.diasAviso));
  });
  return { ...carga, sinLeer: carga.datos ? sinLeer(carga.datos) : 0 };
}

/** Programa las notificaciones del teléfono una vez por sesión y cada vez que cambian las preferencias. */
export function useRecordatorios() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { prefs } = usePreferencias();
  const hecho = useRef('');
  useEffect(() => {
    if (!usuario) return;
    const clave = `${usuario.id}-${prefs.notificaciones}-${prefs.diasAviso}`;
    if (hecho.current === clave) return;
    hecho.current = clave;
    calcularRecordatorios(db, usuario.id, usuario.rol, prefs.diasAviso)
      .then((lista) => programarRecordatorios(lista, prefs.notificaciones))
      .catch(console.error);
  }, [db, usuario, prefs.notificaciones, prefs.diasAviso]);
}
