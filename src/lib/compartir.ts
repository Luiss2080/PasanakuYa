import { Linking } from 'react-native';

import { enlaceWhatsapp } from './pasanaku';

/** Abre WhatsApp con el mensaje listo (al número indicado o para elegir el chat). */
export async function abrirWhatsapp(telefono: string | null | undefined, texto: string): Promise<void> {
  await Linking.openURL(enlaceWhatsapp(telefono, texto));
}

/** Enlace de consulta del participante (HU-05). Abre la app en el teléfono o la vista web de prueba. */
export function enlaceConsulta(token: string): string {
  return `pasanakuya://consulta/${token}`;
}
