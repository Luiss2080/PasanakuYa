import { createContext, useContext } from 'react';

/**
 * Ajustes de presentación que elige la persona en Preferencias: tamaño de letra y reducir el movimiento.
 * Lo usan Texto (escala las letras) y useReducirMovimiento (apaga animaciones).
 */
export type Vista = { escala: number; reducirMovimiento: boolean };

export const VistaContexto = createContext<Vista>({ escala: 1, reducirMovimiento: false });

export const useVista = () => useContext(VistaContexto);
