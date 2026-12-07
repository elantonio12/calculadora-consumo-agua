// Pruebas unitarias de los requerimientos a cargo de Luis: RF-02, RF-03, RF-06, RF-07 y RF-08.
// Cada prueba lleva el ID con el que aparece en docs/PRUEBAS_UNITARIAS_LUIS.md.
// Ejecutar:  npm --prefix client test
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, clasificar, umbrales, ahorroMensual, simularEscenario, recomendacionesPersonalizadas, ACTIVIDADES } from './calculo.js';
import { validarPaso } from './formulario.js';

// Catálogo mínimo y controlado para las pruebas (no depende de la base de datos).
const cat = {
  regaderas: [{ id: 1, litros_min: 4, litros_max: 10 }, { id: 2, litros_min: 26, litros_max: 30 }],
  lavadoras: [{ id: 1, litros_min: 72, litros_max: 98 }],
  trastes: [{ id: 1, litros_min: 100, litros_max: 100 }, { id: 2, litros_min: null, litros_max: null, pide_volumen: true }],
  sanitarios: [
    { id: 1, litros_min: 6, litros_max: 6 },
    { id: 2, litros_min: 4.2, litros_max: 6, litros_reducida: 4.2, litros_completa: 6, doble_descarga: true },
  ],
  riego: [{ id: 1, unidad: 'L/min', litros_min: 30, litros_max: 30 }],
  referencias: [
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Bajo', litros_pp_dia_max: '50' },
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Moderado', litros_pp_dia_max: '100' },
  ],
  recomendaciones: [],
};

// Hogar de 2 personas con valores fáciles de verificar a mano.
const form = () => ({
  personas: '2',
  ducha: { regadera: '1', frecuencia: '7', duracion: '10' },   // 2 x 7 x 10 min x 7 L/min / 7 = 140 L/día
  ropa: { tipo: '1', cargas: '7' },                             // 7 x 85 L / 7 = 85 L/día
  trastes: { metodo: '1', veces: '1', volumen: '' },            // 1 x 100 L = 100 L/día
  sanitario: { tipo: '1', descargas: '5' },                     // 2 x 5 x 6 L = 60 L/día
  riego: { metodo: '1', veces: '7', duracion: '1', volumen: '' }, // 7 x 1 min x 30 L / 7 = 30 L/día
});
const PASOS = ['ducha', 'lavado_ropa', 'lavado_trastes', 'sanitario', 'riego'];

// ================= RF-02 Registro de Consumo de Agua =================

test('PU-RF02-01 respuestas válidas en los cinco pasos no generan errores', () => {
  for (const paso of PASOS) assert.deepEqual(validarPaso(paso, form(), cat), {}, paso);
});

test('PU-RF02-02 campos vacíos se señalan con un mensaje por campo', () => {
  const f = form();
  f.personas = ''; f.ducha.duracion = ''; f.ducha.frecuencia = '';
  const e = validarPaso('ducha', f, cat);
  assert.deepEqual(Object.keys(e).sort(), ['ducha.duracion', 'ducha.frecuencia', 'personas']);
  assert.match(e.personas, /^Escribe/);
});

test('PU-RF02-03 texto, negativos y valores fuera de rango se rechazan', () => {
  const f = form();
  f.ropa.cargas = 'muchas';
  assert.ok(validarPaso('lavado_ropa', f, cat)['ropa.cargas']);
  f.ropa.cargas = '-1';
  assert.match(validarPaso('lavado_ropa', f, cat)['ropa.cargas'], /entre 0 y 200/);
  f.ropa.cargas = '201';
  assert.match(validarPaso('lavado_ropa', f, cat)['ropa.cargas'], /entre 0 y 200/);
});

test('PU-RF02-04 número de personas debe ser entero entre 1 y 50', () => {
  const f = form();
  f.personas = '2.5';
  assert.equal(validarPaso('ducha', f, cat).personas, 'Debe ser un número entero');
  f.personas = '0';
  assert.match(validarPaso('ducha', f, cat).personas, /entre 1 y 50/);
  f.personas = '51';
  assert.match(validarPaso('ducha', f, cat).personas, /entre 1 y 50/);
});

test('PU-RF02-05 más de dos decimales se rechaza', () => {
  const f = form();
  f.ducha.duracion = '7.555';
  assert.equal(validarPaso('ducha', f, cat)['ducha.duracion'], 'Usa hasta dos decimales');
});

test('PU-RF02-06 opción que no existe en el catálogo se rechaza', () => {
  const f = form();
  f.ducha.regadera = '999';
  assert.equal(validarPaso('ducha', f, cat)['ducha.regadera'], 'Elige un tipo de regadera');
});

test('PU-RF02-07 un método sin coeficiente exige el volumen del usuario', () => {
  const f = form();
  f.trastes = { metodo: '2', veces: '2', volumen: '' };
  assert.ok(validarPaso('lavado_trastes', f, cat)['trastes.volumen']);
  f.trastes.volumen = '15';
  assert.deepEqual(validarPaso('lavado_trastes', f, cat), {});
});

test('PU-RF02-08 doble descarga exige descargas reducidas y completas', () => {
  const f = form();
  f.sanitario = { tipo: '2', descargas: '', reducidas: '', completas: '' };
  const e = validarPaso('sanitario', f, cat);
  assert.ok(e['sanitario.reducidas'] && e['sanitario.completas']);
  f.sanitario = { tipo: '2', reducidas: '3', completas: '2' };
  assert.deepEqual(validarPaso('sanitario', f, cat), {});
});

// ================= RF-06 Visualización del consumo por periodo =================

test('PU-RF06-01 consumo diario por actividad con valores calculados a mano', () => {
  const r = calcular(form(), cat);
  assert.deepEqual(r.porActividad, { ducha: 140, lavado_ropa: 85, lavado_trastes: 100, sanitario: 60, riego: 30 });
  assert.equal(r.litros_dia, 415);
  assert.equal(r.por_persona, 207.5);
});

test('PU-RF06-02 semana = día x 7 y mes = día x 30, para total y por actividad', () => {
  const { periodos } = calcular(form(), cat);
  for (const c of ['minimo', 'medio', 'maximo']) {
    assert.equal(periodos.semana.total[c], periodos.dia.total[c] * 7);
    assert.equal(periodos.mes.total[c], periodos.dia.total[c] * 30);
    for (const a of ACTIVIDADES) assert.equal(periodos.mes.porActividad[a][c], periodos.dia.porActividad[a][c] * 30);
  }
});

test('PU-RF06-03 la suma de las actividades es el total y los porcentajes suman 100', () => {
  const r = calcular(form(), cat);
  const suma = ACTIVIDADES.reduce((s, a) => s + r.porActividad[a], 0);
  assert.equal(suma, r.litros_dia);
  const pct = ACTIVIDADES.reduce((s, a) => s + r.porcentajes[a], 0);
  assert.ok(Math.abs(pct - 100) < 1e-9);
});

test('PU-RF06-04 rango por criterio: mínimo <= punto medio <= máximo', () => {
  const r = calcular(form(), cat);
  const t = r.periodos.dia.total;
  assert.ok(t.minimo <= t.medio && t.medio <= t.maximo);
  assert.equal(t.minimo, 2 * 7 * 10 * 4 / 7 + 7 * 72 / 7 + 100 + 60 + 30);  // 342
  assert.equal(t.maximo, 2 * 7 * 10 * 10 / 7 + 7 * 98 / 7 + 100 + 60 + 30); // 488
  assert.equal(calcular({ ...form(), criterio: 'maximo' }, cat).litros_dia, t.maximo);
});

test('PU-RF06-05 consumo cero: totales en 0 y sin actividad principal', () => {
  const f = form();
  f.ducha.frecuencia = '0'; f.ropa.cargas = '0'; f.trastes.veces = '0'; f.sanitario.descargas = '0'; f.riego.veces = '0';
  const r = calcular(f, cat);
  assert.equal(r.litros_dia, 0);
  assert.equal(r.periodos.mes.total.medio, 0);
  assert.equal(r.actividad_mayor, null);
  for (const a of ACTIVIDADES) assert.equal(r.porcentajes[a], 0);
});

// ================= RF-07 Comparación con valores de referencia =================

test('PU-RF07-01 clasificación en los valores límite (100 exacto es Moderado)', () => {
  assert.equal(clasificar(0, cat), 'BAJO');
  assert.equal(clasificar(49.99, cat), 'BAJO');
  assert.equal(clasificar(50, cat), 'MODERADO');
  assert.equal(clasificar(100, cat), 'MODERADO');
  assert.equal(clasificar(100.01, cat), 'ALTO');
});

test('PU-RF07-02 los umbrales se leen del catálogo y, si faltan, valen 50 y 100', () => {
  assert.deepEqual(umbrales(cat), { bajoMax: 50, moderadoMax: 100 });
  assert.deepEqual(umbrales({ referencias: [] }), { bajoMax: 50, moderadoMax: 100 });
  const otro = { referencias: [
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Bajo', litros_pp_dia_max: '40' },
    { esquema: 'PROPUESTA_PROYECTO', nivel: 'Moderado', litros_pp_dia_max: '80' },
  ] };
  assert.equal(clasificar(45, otro), 'MODERADO');
  assert.equal(clasificar(85, otro), 'ALTO');
});

test('PU-RF07-03 el nivel del resultado corresponde a los litros por persona', () => {
  const alto = calcular(form(), cat); // 207.5 L/persona/día
  assert.equal(alto.nivel, 'ALTO');
  assert.equal(alto.nivel, clasificar(alto.por_persona, cat));
  const f = form();
  f.ducha.frecuencia = '0'; f.ropa.cargas = '0'; f.riego.veces = '0'; f.trastes.veces = '0'; // queda sanitario: 30 L/persona
  const bajo = calcular(f, cat);
  assert.equal(bajo.por_persona, 30);
  assert.equal(bajo.nivel, 'BAJO');
});

// ================= RF-03 Generación de recomendaciones personalizadas =================

const rec = (id, actividad, extra) => ({ id, actividad, texto: 'Recomendación ' + id, aplica_ids: null, ...extra });
const catRec = {
  ...cat,
  recomendaciones: [
    rec(1, 'ducha', { ahorro_min: 50, ahorro_max: 50, por_uso: 'DUCHA', aplica_ids: [1] }),
    // Ahorro pequeño a propósito: la única razón para excluirla debe ser que no es la regadera elegida.
    rec(2, 'ducha', { ahorro_min: 5, ahorro_max: 5, por_uso: 'DUCHA', aplica_ids: [2] }),
    rec(3, 'lavado_ropa', { ahorro_min: 46, ahorro_max: 72, por_uso: 'CICLO' }),
    rec(4, 'lavado_trastes', { ahorro_min: 81, ahorro_max: 81, por_uso: 'LAVADO' }),
    rec(5, 'riego', { ahorro_min: null, ahorro_max: null, por_uso: null }),
    rec(6, 'ducha', { ahorro_min: null, ahorro_max: null, por_uso: null }),
    rec(7, 'ducha', { ahorro_min: null, ahorro_max: null, por_uso: null, aplica_ids: [2] }),
  ],
};

test('PU-RF03-01 la actividad de mayor consumo se identifica correctamente', () => {
  assert.equal(calcular(form(), cat).actividad_mayor, 'ducha'); // 140 L de 415
});

test('PU-RF03-02 solo se recomiendan opciones que aplican a lo que eligió el usuario', () => {
  const f = form();
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  const ids = conCifra.map((r) => r.id);
  assert.ok(ids.includes(1), 'regadera 1 elegida');
  assert.ok(!ids.includes(2), 'la 2 es para regadera convencional');
  const { sinCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  assert.ok(!sinCifra.some((r) => r.id === 7), 'también se filtran las que no tienen cifra');
  // Con la regadera convencional elegida, ahora sí aparece la 2.
  const g = form(); g.ducha.regadera = '2';
  assert.ok(recomendacionesPersonalizadas(g, catRec, calcular(g, catRec)).conCifra.some((r) => r.id === 2));
});

test('PU-RF03-03 el ahorro se multiplica por las respuestas y se ordena de mayor a menor', () => {
  const f = form();
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  const r1 = conCifra.find((r) => r.id === 1);
  assert.equal(r1.ahorroMesMax, 50 * 60); // 2 personas x 7 duchas x 30 / 7 = 60 duchas al mes
  for (let i = 1; i < conCifra.length; i++) assert.ok(conCifra[i - 1].ahorroMesMax >= conCifra[i].ahorroMesMax);
});

test('PU-RF03-04 una actividad que no se realiza no recibe recomendaciones', () => {
  const f = form();
  f.ropa.cargas = '0';
  const { conCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  assert.ok(!conCifra.some((r) => r.actividad === 'lavado_ropa'));
});

test('PU-RF03-05 las recomendaciones sin cifra de la actividad principal van primero', () => {
  const f = form();
  const { sinCifra } = recomendacionesPersonalizadas(f, catRec, calcular(f, catRec));
  assert.deepEqual(sinCifra.map((r) => r.id), [6, 5]); // 6 es de ducha (la mayor), 5 de riego
});

test('PU-RF03-06 hay al menos una recomendación para la actividad principal', () => {
  const f = form();
  const r = calcular(f, catRec);
  const { conCifra, sinCifra } = recomendacionesPersonalizadas(f, catRec, r);
  assert.ok([...conCifra, ...sinCifra].some((x) => x.actividad === r.actividad_mayor));
});

// ================= RF-08 Estimación del ahorro potencial =================

test('PU-RF08-01 el ahorro es proporcional a la reducción del uso', () => {
  const r = calcular(form(), cat);
  const consumoMes = r.periodos.mes.porActividad.ducha.medio; // 4200 L
  assert.equal(ahorroMensual(r, 'ducha', 10, 5), consumoMes / 2);
  assert.equal(ahorroMensual(r, 'ducha', 10, 0), consumoMes);
});

test('PU-RF08-02 el ahorro queda entre 0 y el consumo de la actividad', () => {
  const r = calcular(form(), cat);
  const consumoMes = r.periodos.mes.porActividad.ducha.medio;
  assert.equal(ahorroMensual(r, 'ducha', 10, 12), 0);          // usar más no da ahorro negativo
  assert.equal(ahorroMensual(r, 'ducha', 10, -5), consumoMes);  // nunca más que lo que se consume
  assert.equal(ahorroMensual(r, 'ducha', 0, 0), 0);             // sin uso actual no hay ahorro
  assert.equal(ahorroMensual(r, 'ducha', 10, Number.NaN), 0);
});

test('PU-RF08-03 el ahorro usa el criterio elegido (mínimo, medio o máximo)', () => {
  const minimo = calcular({ ...form(), criterio: 'minimo' }, cat);
  const maximo = calcular({ ...form(), criterio: 'maximo' }, cat);
  assert.equal(ahorroMensual(minimo, 'ducha', 10, 5), minimo.periodos.mes.porActividad.ducha.minimo / 2);
  assert.equal(ahorroMensual(maximo, 'ducha', 10, 5), maximo.periodos.mes.porActividad.ducha.maximo / 2);
});

test('PU-RF08-04 el escenario de enjabonado exige confirmar que es comparable', () => {
  const f = form();
  const r = calcular(f, cat);
  const esc = { actividad: 'ducha', escenario: 'ENJABONAR' };
  assert.throws(() => simularEscenario(r, f, esc, { minutos: 2, comparable: false }), /Confirma/);
  const { ahorro } = simularEscenario(r, f, esc, { minutos: 2, comparable: true });
  assert.equal(ahorro, r.periodos.mes.porActividad.ducha.medio * 0.2); // 2 de 10 minutos
  assert.throws(() => simularEscenario(r, f, esc, { minutos: 11, comparable: true })); // más minutos que la ducha
});

test('PU-RF08-05 una alternativa que gasta más reporta 0 de ahorro y el incremento', () => {
  const f = form();
  const r = calcular(f, cat);
  const base = r.periodos.mes.porActividad.riego.medio; // 900 L/mes
  const salida = simularEscenario(r, f, { actividad: 'riego', escenario: 'CUBETA' }, { litros: 60, comparable: true });
  assert.equal(salida.ahorro, 0);
  assert.equal(salida.incremento, 60 * 7 * 30 / 7 - base); // 1800 - 900
});
