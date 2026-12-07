// Pruebas con el ejecutor integrado de Node:  npm test   (sin dependencias extra)
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, ahorroDucha, ahorroMensual, clasificar, valorMedio } from './calculo.js';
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

import { recomendacionesPersonalizadas } from './calculo.js';

const catRec = {
  ...cat,
  regaderas: [{ id: 1, litros_min: 4, litros_max: 10 }, { id: 4, litros_min: 26, litros_max: 30 }],
  recomendaciones: [
    { id: 1, actividad: 'ducha', texto: 'Acorta 5 min (NOM)', ahorro_min: 50, ahorro_max: 50, por_uso: 'DUCHA', aplica_ids: [1] },
    { id: 2, actividad: 'ducha', texto: 'Acorta 5 min (convencional)', ahorro_min: 130, ahorro_max: 150, por_uso: 'DUCHA', aplica_ids: [4] },
    { id: 3, actividad: 'ducha', texto: 'Cierra la llave', ahorro_min: null, ahorro_max: null, por_uso: null, aplica_ids: null },
    { id: 4, actividad: 'lavado_ropa', texto: 'Carga frontal', ahorro_min: 46, ahorro_max: 72, por_uso: 'CICLO', aplica_ids: [1] },
    { id: 5, actividad: 'sanitario', texto: 'Doble descarga', ahorro_min: 1.8, ahorro_max: 1.8, por_uso: 'DESCARGA', aplica_ids: [9] },
    { id: 6, actividad: 'lavado_trastes', texto: 'Enjabona', ahorro_min: null, ahorro_max: 25, por_uso: 'LAVADO', aplica_ids: null },
    { id: 7, actividad: 'riego', texto: 'Cubeta', ahorro_min: null, ahorro_max: null, por_uso: null, aplica_ids: [1] },
  ],
};

test('solo muestra las que aplican a lo que elegiste', () => {
  const f = form();
  const { conCifra, sinCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  const ids = conCifra.map((r) => r.id);
  assert.ok(ids.includes(1));          // regadera NOM elegida
  assert.ok(!ids.includes(2));         // es para regadera convencional
  assert.ok(!ids.includes(5));         // tu inodoro no es de doble descarga
  assert.deepEqual(sinCifra.map((r) => r.id).sort(), [3, 7]);
});

test('multiplica el ahorro por tus respuestas y ordena de mayor a menor', () => {
  const f = form(); // 2 personas, 7 duchas/sem, 7 cargas/sem, 1 lavado/día
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  const ducha = conCifra.find((r) => r.id === 1);
  assert.equal(ducha.ahorroMesMax, 50 * 60);          // 2 x 7 x 30 / 7 = 60 duchas al mes
  const lav = conCifra.find((r) => r.id === 4);
  assert.equal(lav.ahorroMesMin, 46 * 30);            // 7 cargas/sem -> 30 al mes
  assert.equal(lav.ahorroMesMax, 72 * 30);
  const enj = conCifra.find((r) => r.id === 6);
  assert.equal(enj.ahorroMesMin, null);               // "hasta 25 L": solo máximo
  assert.equal(enj.ahorroMesMax, 25 * 30);
  for (let i = 1; i < conCifra.length; i++) assert.ok(conCifra[i - 1].ahorroMesMax >= conCifra[i].ahorroMesMax);
});

test('no recomienda acortar si tu ducha ya es más corta que el ahorro', () => {
  const f = form();
  f.ducha.duracion = '3'; // 3 min x 7 L/min = 21 L por ducha < 50 L de ahorro
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  assert.ok(!conCifra.some((r) => r.id === 1));
});

test('no recomienda nada de una actividad que no haces', () => {
  const f = form();
  f.ropa.cargas = '0';
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  assert.ok(!conCifra.some((r) => r.actividad === 'lavado_ropa'));
});

test('genera rangos por actividad y periodo para cada criterio', () => {
  const f = form();
  for (const [criterio, ducha] of [['minimo', 80], ['medio', 140], ['maximo', 200]]) {
    const r = calcular({ ...f, criterio }, cat);
    assert.equal(r.porActividad.ducha, ducha);
    assert.equal(r.periodos.semana.porActividad.ducha[criterio], ducha * 7);
    assert.equal(r.periodos.mes.total[criterio], r.litros_dia * 30);
    assert.equal(r.periodos.mes.porPersona[criterio], r.litros_dia * 15);
    assert.deepEqual(r.periodos.dia.porActividad.ducha, { minimo: 80, medio: 140, maximo: 200 });
  }
});

test('separa descargas y conserva su consumo en los tres criterios', () => {
  const f = form();
  const doble = { ...cat, sanitarios: [{ id: 1, doble_descarga: true, litros_reducida: 4.2, litros_completa: 6 }] };
  f.sanitario = { tipo: '1', reducidas: '3', completas: '2' };
  assert.deepEqual(calcular(f, doble).periodos.dia.porActividad.sanitario, { minimo: 49.2, medio: 49.2, maximo: 49.2 });
  f.sanitario.completas = '';
  assert.throws(() => calcular(f, doble), /Descargas completas/);
});

test('rechaza coeficientes nulos, respuestas inválidas y opciones ausentes', () => {
  assert.throws(() => calcular(form(), { ...cat, regaderas: [{ id: 1, litros_min: null, litros_max: 10 }] }), /coeficientes/);
  assert.throws(() => calcular({ ...form(), criterio: null }, cat), /Criterio/);
  assert.throws(() => calcular({ ...form(), personas: true }, cat), /Personas/);
  assert.throws(() => calcular({ ...form(), ropa: { tipo: 999, cargas: 1 } }, cat), /catálogo/);
  assert.throws(() => calcular({ ...form(), trastes: { metodo: 2, veces: 1, volumen: '' } }, cat), /Volumen/);
});

test('el riego con coeficiente por uso no se multiplica por minutos', () => {
  const f = form();
  const riego = [{ id: 1, unidad: 'L/uso', litros_min: 12, litros_max: 18 }];
  f.riego.duracion = '';
  const r = calcular(f, { ...cat, riego });
  assert.deepEqual(r.periodos.dia.porActividad.riego, { minimo: 12, medio: 15, maximo: 18 });
});

test('las recomendaciones de doble descarga solo cuentan las descargas completas', () => {
  const f = form();
  f.sanitario = { tipo: '9', reducidas: '4', completas: '1' };
  const doble = { ...catRec, sanitarios: [{ id: 9, doble_descarga: true, litros_reducida: 4.2, litros_completa: 6 }] };
  let r = recomendacionesPersonalizadas(f, doble, calcular(f, doble));
  assert.equal(r.conCifra.find((x) => x.id === 5).ahorroMesMax, 2 * 30 * 1.8);
  f.sanitario.completas = '0';
  r = recomendacionesPersonalizadas(f, doble, calcular(f, doble));
  assert.ok(!r.conCifra.some((x) => x.id === 5));
});

test('el simulador usa el consumo seleccionado y limita ahorros para cualquier actividad', () => {
  const r = calcular({ ...form(), criterio: 'minimo' }, cat);
  for (const actividad of Object.keys(r.porActividad)) {
    const consumo = r.periodos.mes.porActividad[actividad].minimo;
    assert.equal(ahorroMensual(r, actividad, 10, 11), 0);
    assert.equal(ahorroMensual(r, actividad, 10, 5), consumo / 2);
    assert.equal(ahorroMensual(r, actividad, 10, -5), consumo);
    assert.equal(ahorroMensual(r, actividad, 0, 0), 0);
  }
});

test('medir caudal distingue minutos y horas', async () => {
  const { caudalMedido } = await import('./calculo.js');
  assert.equal(caudalMedido(10, 40), 15);
  assert.equal(caudalMedido(1, 60, true), 60);
  assert.throws(() => caudalMedido(10, 0));
});

test('simula ahorros condicionados, límites e incrementos a partir del resultado guardado', async () => {
  const { simularEscenario } = await import('./calculo.js');
  const f = form();
  const r = calcular(f, cat);
  const simular = (actividad, escenario, datos, porcentajes = {}) =>
    simularEscenario(r, f, { actividad, escenario, ...porcentajes }, datos);
  assert.equal(simular('ducha', 'ENJABONAR', { minutos: 2, comparable: true }).ahorro, 840);
  assert.throws(() => simular('ducha', 'ENJABONAR', { minutos: 12, comparable: true }));
  assert.throws(() => simular('ducha', 'ENJABONAR', { minutos: 2 }));
  assert.ok(Math.abs(simular('lavado_ropa', 'CARGA_COMPLETA', { ciclos: 6, comparable: true }).ahorro - 85 * 30 / 7) < 0.001);
  assert.deepEqual(simular('riego', 'CUBETA', { litros: 35, comparable: true }), { ahorro: 0, incremento: 150 });
  assert.throws(() => simular('riego', 'MICROIRRIGACION', {}, { ahorro_min: 20, ahorro_max: 50 }));
  assert.deepEqual(simular('riego', 'MICROIRRIGACION', { comparable: true }, { ahorro_min: 20, ahorro_max: 50 }),
    { minimo: 180, maximo: 450, incremento: 0 });
});
