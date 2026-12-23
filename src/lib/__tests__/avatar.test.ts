import { fotoDesdeSelector, guardarAvatarTexto, leerAvatar, leerFoto, MAX_FOTO, PREFIJO_FOTO } from '../avatar';

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

describe('foto del avatar', () => {
  it('arma y lee la foto que devuelve el selector', () => {
    const valor = fotoDesdeSelector({ base64: PIXEL, mimeType: 'image/png', uri: 'file:///x.png' });
    expect(valor).toBe(`${PREFIJO_FOTO}data:image/png;base64,${PIXEL}`);
    expect(leerFoto(valor)).toBe(`data:image/png;base64,${PIXEL}`);
  });
  it('en la web usa la dirección data: cuando no viene base64 aparte', () => {
    expect(leerFoto(fotoDesdeSelector({ uri: `data:image/jpeg;base64,${PIXEL}` }))).toBe(`data:image/jpeg;base64,${PIXEL}`);
  });
  it('rechaza archivos que no son imágenes, rutas sueltas y fotos demasiado pesadas', () => {
    expect(fotoDesdeSelector({ uri: 'file:///x.jpg' })).toBeNull();
    expect(fotoDesdeSelector({ uri: 'data:text/html;base64,PHA+' })).toBeNull();
    expect(fotoDesdeSelector({ base64: 'A'.repeat(MAX_FOTO), uri: '' })).toBeNull();
    expect(leerFoto('star:#db2777')).toBeNull();
    expect(leerFoto(null)).toBeNull();
  });
  it('una foto no se confunde con un avatar de ícono', () => {
    expect(leerAvatar(`${PREFIJO_FOTO}data:image/png;base64,${PIXEL}`)).toBeNull();
    expect(leerFoto(guardarAvatarTexto({ icono: 'star', color: '#db2777' }))).toBeNull();
  });
});
