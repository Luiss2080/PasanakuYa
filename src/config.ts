import type { Config } from './lib/modelo';

// Formularios y consultas propios de esta app.
export const config: Config = {
  uno: "grupo",
  resumen: {"etiqueta":"Bolsa por ronda","dinero":true,"sql":"SELECT g.monto_aporte * (SELECT COUNT(*) FROM participantes p WHERE p.grupo_id = g.id) AS v FROM grupos g WHERE g.id = ?"},
  campos: [{"etiqueta":"Nombre del grupo","tipo":"texto"},{"etiqueta":"Aporte por ronda (Bs)","tipo":"positivo"}],
  insertar: [{"sql":"INSERT INTO grupos (nombre, monto_aporte, fecha_inicio) VALUES (?, ?, ?)","args":[0,1,"hoy"]}],
  listar: "SELECT id, nombre AS titulo, 'Aporte Bs ' || monto_aporte || ' · ' || frecuencia AS detalle FROM grupos ORDER BY id DESC",
  secciones: [{"titulo":"Participantes","campos":[{"etiqueta":"Nombre","tipo":"texto"},{"etiqueta":"Teléfono","tipo":"texto?"},{"etiqueta":"Turno","tipo":"positivo?"}],"insertar":{"sql":"INSERT INTO participantes (grupo_id, nombre, telefono, turno) VALUES (?, ?, ?, ?)","args":["id",0,1,2]},"listar":"SELECT id, nombre AS titulo, COALESCE('Turno ' || turno, 'Sin turno') AS detalle FROM participantes WHERE grupo_id = ? ORDER BY turno, id"}],
};
