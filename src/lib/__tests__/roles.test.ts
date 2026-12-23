import { puede, validarClave, validarUsuario } from '../roles';

describe('roles', () => {
  it('el organizador gestiona y el participante solo consulta', () => {
    expect(puede('organizador', 'gestionar')).toBe(true);
    expect(puede('participante', 'gestionar')).toBe(false);
    expect(puede('participante', 'aceptar_reglas')).toBe(true);
    expect(puede(null, 'aceptar_reglas')).toBe(false);
  });
  it('valida usuario y contraseña', () => {
    expect(validarUsuario('')).toBe('Completa este campo');
    expect(validarUsuario('ab')).toMatch(/3 caracteres/);
    expect(validarUsuario('josé')).toMatch(/sin espacios/);
    expect(validarUsuario('carmen.q')).toBeNull();
    expect(validarClave('123')).toMatch(/6 caracteres/);
    expect(validarClave('pasanaku')).toBeNull();
  });
});
