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

test('usa los desgloses guardados y mantiene huecos para estimaciones anteriores', () => {
  const e = (id, porActividad) => ({
    id_estimacion: id, fecha: '2026-12-01', num_personas: 2,
    resultado: porActividad ? { porActividad } : null,
  });
  const filas = [e(3, { ducha: 100, lavado_ropa: 70 }), e(1), e(2, { ducha: 200, lavado_ropa: 70 })];
  const a = avancePorActividad(filas);
  assert.deepEqual(a.ducha.puntos.map((p) => p.valor), [null, 100, 50]);
  assert.equal(a.ducha.cambioPct, -50);
  assert.equal(a.lavado_ropa.cambioPct, 0);
  assert.equal(a.riego.cambioPct, null);
});

test('estado de la meta', () => {
  assert.deepEqual(estadoMeta(120, 100), { alcanzada: false, faltan: 20, pctReducir: (20 / 120) * 100 });
  assert.equal(estadoMeta(90, 100).alcanzada, true);
  assert.equal(estadoMeta(90, 100).faltan, 0);
  assert.equal(estadoMeta(90, null), null);
});
