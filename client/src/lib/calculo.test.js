// Pruebas con el ejecutor integrado de Node:  npm test   (sin dependencias extra)
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, ahorroDucha, clasificar, valorMedio } from './calculo.js';
import { formInicial } from './formulario.js';

const cat = {
  regaderas: [{ id: 1, litros_min: 4, litros_max: 10 }],
  lavadoras: [{ id: 1, litros_min: 72, litros_max: 98 }],
  trastes: [{ id: 1, litros_min: 100, litros_max: 100 }, { id: 2, litros_min: null, litros_max: null, pide_volumen: true }],
  sanitarios: [{ id: 1, litros_min: 6, litros_max: 6 }],
  riego: [{ id: 1, unidad: 'L/min', litros_min: 30, litros_max: 30 }, { id: 2, unidad: 'L/uso', pide_volumen: true }],
  referencias: [
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Bajo', litros_pp_dia_max: '50' },
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Moderado', litros_pp_dia_max: '100' },
  ],
};
const form = () => ({
  ...formInicial(), personas: '2',
  ducha: { regadera: '1', frecuencia: '7', duracion: '10' },
  ropa: { tipo: '1', cargas: '7' },
  trastes: { metodo: '1', veces: '1', volumen: '' },
  sanitario: { tipo: '1', descargas: '5' },
  riego: { metodo: '1', veces: '7', duracion: '1', volumen: '' },
});

test('valor medio del rango', () => assert.equal(valorMedio({ litros_min: 4, litros_max: 10 }), 7));

test('calcula cada actividad en L/día', () => {
  const r = calcular(form(), cat);
  assert.equal(r.porActividad.ducha, 2 * 7 * 10 * 7 / 7); // 140
  assert.equal(r.porActividad.lavado_ropa, 85);            // 7 cargas x 85 L / 7
  assert.equal(r.porActividad.lavado_trastes, 100);
  assert.equal(r.porActividad.sanitario, 60);              // 2 x 5 x 6
  assert.equal(r.porActividad.riego, 30);                  // 7 x 1 min x 30 L / 7
  assert.equal(r.litros_dia, 415);
  assert.equal(r.por_persona, 207.5);
  assert.equal(r.actividad_mayor, 'ducha');
  assert.equal(Math.round(Object.values(r.porcentajes).reduce((a, b) => a + b, 0)), 100);
});

test('usa el volumen del usuario cuando el método lo pide', () => {
  const f = form();
  f.trastes = { metodo: '2', veces: '2', volumen: '15' };
  f.riego = { metodo: '2', veces: '7', duracion: '', volumen: '14' };
  const r = calcular(f, cat);
  assert.equal(r.porActividad.lavado_trastes, 30);
  assert.equal(r.porActividad.riego, 14);
});

test('clasifica con los umbrales de la propuesta (50 y 100, el 100 es Moderado)', () => {
  assert.equal(clasificar(49.9, cat), 'BAJO');
  assert.equal(clasificar(50, cat), 'MODERADO');
  assert.equal(clasificar(100, cat), 'MODERADO');
  assert.equal(clasificar(100.1, cat), 'ALTO');
});

test('todo en cero no revienta', () => {
  const f = form();
  f.ducha.frecuencia = '0'; f.ropa.cargas = '0'; f.trastes.veces = '0'; f.sanitario.descargas = '0'; f.riego.veces = '0';
  const r = calcular(f, cat);
  assert.equal(r.litros_dia, 0);
  assert.equal(r.actividad_mayor, null);
  assert.equal(r.nivel, 'BAJO');
});

test('ahorro mensual de acortar la ducha', () => {
  // 2 personas x 7 duchas/semana x 4 min x 7 L/min = 392 L/semana -> 56 L/día -> 1680 L/mes
  assert.equal(ahorroDucha(form(), cat, 6), 1680);
  assert.equal(ahorroDucha(form(), cat, 15), 0); // no puede ser negativo
});
