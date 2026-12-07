const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { PGlite } = require('@electric-sql/pglite');
const crearApp = require('../app');

const leer = (nombre) => fs.readFileSync(path.join(__dirname, '..', 'db', nombre), 'utf8');
const v2 = 'migracion_recomendaciones_v2.sql';
const v3 = 'migracion_motor_v3.sql';
const v4 = 'migracion_coeficientes_v4.sql';

let pg;
beforeAll(async () => {
  pg = new PGlite();
  for (const f of ['schema.sql', 'seed_catalogos.sql', 'seed_recomendaciones.sql', v2]) await pg.exec(leer(f));
}, 20000);
afterAll(() => pg.close());

test('actualiza una base con historial, conserva filas y permite repetir v3 y v4', async () => {
  await pg.exec('ALTER TABLE usuarios DROP COLUMN meta_litros_pp'); // Esquema instalado antes de las metas.
  const db = { query: pg.query.bind(pg), transaction: pg.transaction.bind(pg) };
  const app = crearApp({ db, isProd: false, sessionSecret: 'secreto-de-prueba' });
  const registro = await request(app).post('/api/auth/registro')
    .send({ nombre: 'Historial', correo: 'historial@example.test', contrasena: 'clave-de-prueba' });
  expect(registro.status).toBe(201);
  const cookie = registro.headers['set-cookie'][0];
  await pg.exec(`
    INSERT INTO estimaciones (id_usuario, fecha, num_personas, litros_dia, litros_semana, litros_mes, actividad_mayor, nivel)
    SELECT id_usuario, '2025-01-15T14:00:00Z', 2, 90.12, 631.00, 2703.04, 'ducha', 'BAJO' FROM usuarios;
    INSERT INTO estimaciones (id_usuario, num_personas, litros_dia, litros_semana, litros_mes)
    SELECT id_usuario, 1, 10.25, 71.82, 307.10 FROM usuarios;
    INSERT INTO descarga_sanitario (id_estimacion, id_tipo_sanitario, descargas_dia)
      SELECT 1, id_tipo_sanitario, 7.25 FROM tipo_sanitario WHERE nombre = 'Doble descarga (definición normativa)';
    INSERT INTO ducha (id_estimacion, id_tipo_regadera, frecuencia_semanal, duracion_min)
      SELECT 1, min(id_tipo_regadera), 7, 10 FROM tipo_regadera;
    INSERT INTO lavado_ropa (id_estimacion, id_tipo_lavadora, cargas_semana)
      SELECT 1, min(id_tipo_lavadora), 2 FROM tipo_lavadora;
    INSERT INTO lavado_trastes (id_estimacion, id_metodo_trastes, frecuencia_diaria)
      SELECT 1, min(id_metodo_trastes), 2 FROM metodo_trastes;
    INSERT INTO riego (id_estimacion, id_metodo_riego, frecuencia_semanal, duracion_min)
      SELECT 1, min(id_metodo_riego), 0, 0 FROM metodo_riego;
    INSERT INTO estimacion_recomendacion (id_estimacion, id_recomendacion)
      SELECT 1, min(id_recomendacion) FROM recomendaciones;
  `);

  const tablas = ['usuarios', 'sesiones', 'estimaciones', 'ducha', 'lavado_ropa', 'lavado_trastes',
    'descarga_sanitario', 'riego', 'estimacion_recomendacion', 'recomendaciones', 'tipo_sanitario'];
  const capturar = async () => {
    const datos = {};
    for (const tabla of tablas) {
      const { rows } = await pg.query('SELECT to_jsonb(t) AS fila FROM ' + tabla + ' AS t ORDER BY 1');
      datos[tabla] = rows.map(({ fila }) => fila);
    }
    return datos;
  };
  const antes = await capturar();

  await pg.exec(leer(v3));
  const primera = await capturar();
  await pg.exec(leer(v3));
  expect(await capturar()).toEqual(primera);
  for (const tabla of tablas) {
    const columnas = Object.keys(antes[tabla][0]);
    const anteriores = primera[tabla].map((fila) => Object.fromEntries(columnas.map((c) => [c, fila[c]])));
    expect(anteriores).toEqual(expect.arrayContaining(antes[tabla]));
    expect(anteriores).toHaveLength(antes[tabla].length);
  }

  const { rows: columnas } = await pg.query(`
    SELECT numeric_precision, numeric_scale FROM information_schema.columns
     WHERE table_name = 'estimaciones' AND column_name IN ('litros_dia', 'litros_semana', 'litros_mes')
  `);
  expect(columnas).toEqual(Array(3).fill({ numeric_precision: 14, numeric_scale: 2 }));
  expect(primera.estimaciones.every((e) => e.resultado === null && e.criterio === null)).toBe(true);
  expect(primera.descarga_sanitario[0]).toMatchObject({
    descargas_dia: 7.25, descargas_reducidas_dia: null, descargas_completas_dia: null,
  });

  const previasV4 = await capturar();
  await pg.exec(leer('migracion_metas.sql'));
  await pg.exec('UPDATE usuarios SET meta_litros_pp = 75');
  const catalogoAnterior = (await pg.query('SELECT id_tipo_lavadora, nombre, litros_min, litros_max FROM tipo_lavadora ORDER BY id_tipo_lavadora')).rows;
  await pg.exec(leer(v4));
  const migradas = await capturar();
  await pg.exec(leer(v4));
  expect(await capturar()).toEqual(migradas);
  expect(migradas.usuarios[0].meta_litros_pp).toBe(75);
  expect(migradas.estimaciones).toEqual(previasV4.estimaciones);
  expect(migradas.estimacion_recomendacion).toEqual(previasV4.estimacion_recomendacion);
  expect(migradas.lavado_ropa[0]).toMatchObject({ ...previasV4.lavado_ropa[0], litros_ciclo_usuario: null, kg_por_ciclo: null });
  expect(migradas.riego[0]).toMatchObject({ ...previasV4.riego[0], grupos_emisores: null, cantidad_dispositivos: null });
  expect((await pg.query('SELECT id_tipo_lavadora, nombre, litros_min, litros_max FROM tipo_lavadora ORDER BY id_tipo_lavadora')).rows.slice(0, catalogoAnterior.length)).toEqual(catalogoAnterior);

  const detalle = await request(app).get('/api/estimaciones/1').set('Cookie', cookie);
  expect(detalle.status).toBe(200);
  expect(detalle.body).toMatchObject({
    fecha: '2025-01-15T14:00:00.000Z', litros_dia: 90.12, litros_semana: 631,
    litros_mes: 2703.04, actividad_mayor: 'ducha', nivel: 'BAJO', resultado: null,
  });
  const incompleta = await request(app).get('/api/estimaciones/2').set('Cookie', cookie);
  expect(incompleta.status).toBe(200);
  expect(incompleta.body).toMatchObject({
    litros_dia: 10.25, litros_semana: 71.82, litros_mes: 307.1, resultado: null,
    respuestas: { ducha: null, lavado_ropa: null, lavado_trastes: null, sanitario: null, riego: null },
  });
});
