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
