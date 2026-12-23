/** Avatar del perfil: un ícono y un color elegidos por la persona (sin fotos: todo queda en el teléfono). */

export const ICONOS_AVATAR = ['person', 'happy', 'flower', 'star', 'heart', 'leaf', 'sunny', 'storefront', 'football', 'musical-notes', 'paw', 'diamond'] as const;
export const COLORES_AVATAR = ['#6d28d9', '#8b5cf6', '#db2777', '#ea580c', '#d97706', '#16a34a', '#0d9488', '#2563eb', '#1e1b4b'] as const;

export type IconoAvatar = (typeof ICONOS_AVATAR)[number];
export type Avatar = { icono: IconoAvatar; color: string };

/** «icono:#color» → avatar; null si no hay o no es válido (se muestran las iniciales). */
export function leerAvatar(valor: string | null | undefined): Avatar | null {
  if (!valor) return null;
  const [icono, color] = valor.split(':');
  if (!(ICONOS_AVATAR as readonly string[]).includes(icono)) return null;
  if (!(COLORES_AVATAR as readonly string[]).includes(color)) return null;
  return { icono: icono as IconoAvatar, color };
}

export const guardarAvatarTexto = (a: Avatar) => `${a.icono}:${a.color}`;
