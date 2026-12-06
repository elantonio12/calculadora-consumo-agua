import test from 'node:test';
import assert from 'node:assert/strict';
import { resumenProgreso } from './progreso.js';

const h = [ // la API los manda del más nuevo al más viejo
  { id_estimacion: 3, fecha: '2026-12-05T10:00:00Z', litros_dia: '240', num_personas: 3, nivel: 'MODERADO' },
  { id_estimacion: 2, fecha: '2026-11-20T10:00:00Z', litros_dia: '400', num_personas: 4, nivel: 'MODERADO' },
  { id_estimacion: 1, fecha: '2026-11-01T10:00:00Z', litros_dia: '450', num_personas: 3, nivel: 'ALTO' },
];

test('ordena del más viejo al más nuevo y calcula L por persona', () => {
  const r = resumenProgreso(h);
  assert.deepEqual(r.puntos.map((p) => p.id), [1, 2, 3]);
  assert.deepEqual(r.puntos.map((p) => p.porPersona), [150, 100, 80]);
});

test('cambio contra la anterior y mejor registro', () => {
  const r = resumenProgreso(h);
  assert.equal(r.ultima.id, 3);
  assert.equal(r.anterior.id, 2);
  assert.equal(Math.round(r.cambioPct), -20); // de 100 a 80
  assert.equal(r.mejor.id, 3);
});

test('con una o cero estimaciones no hay cambio', () => {
  assert.equal(resumenProgreso(h.slice(0, 1)).cambioPct, null);
  const vacio = resumenProgreso([]);
  assert.equal(vacio.ultima, null);
  assert.equal(vacio.mejor, null);
});

import { avancePorActividad, estadoMeta } from './progreso.js';

const catA = {
  regaderas: [{ id: 1, litros_min: 10, litros_max: 10 }],
  lavadoras: [{ id: 1, litros_min: 70, litros_max: 70 }],
  trastes: [{ id: 1, litros_min: 20, litros_max: 20 }],
  sanitarios: [{ id: 1, litros_min: 6, litros_max: 6 }],
  riego: [{ id: 1, unidad: 'L/min', litros_min: 10, litros_max: 10 }],
  referencias: [],
};
const est = (id, fecha, dur, personas) => ({
  id_estimacion: id, fecha, num_personas: personas,
  respuestas: {
    ducha: { id_tipo_regadera: 1, frecuencia_semanal: 7, duracion_min: dur },
    lavado_ropa: { id_tipo_lavadora: 1, cargas_semana: 7 },
    lavado_trastes: { id_metodo_trastes: 1, frecuencia_diaria: 1, volumen_usuario_l: null },
    sanitario: { id_tipo_sanitario: 1, descargas_dia: 5 },
    riego: { id_metodo_riego: 1, frecuencia_semanal: 0, duracion_min: 10, volumen_usuario_l: null },
  },
});

test('avance por actividad en L por persona al día', () => {
  const a = avancePorActividad([est(1, '2026-11-01', 10, 2), est(2, '2026-12-01', 5, 2)], catA);
  assert.deepEqual(a.ducha.puntos.map((p) => p.valor), [100, 50]); // 7 x 10 min x 10 L / 7 por persona
  assert.equal(Math.round(a.ducha.cambioPct), -50);
  assert.deepEqual(a.lavado_ropa.puntos.map((p) => p.valor), [35, 35]); // 70 L/día entre 2
  assert.equal(a.lavado_ropa.cambioPct, 0);
  assert.equal(a.riego.cambioPct, null); // 0 -> 0: sin cambio que medir
});

test('estado de la meta', () => {
  assert.deepEqual(estadoMeta(120, 100), { alcanzada: false, faltan: 20, pctReducir: (20 / 120) * 100 });
  assert.equal(estadoMeta(90, 100).alcanzada, true);
  assert.equal(estadoMeta(90, 100).faltan, 0);
  assert.equal(estadoMeta(90, null), null);
});
