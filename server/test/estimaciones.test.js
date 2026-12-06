const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');
const crearApp = require('../app');

let pg, app, cat, cookie, cookie2;
const db = { query: (t, p) => pg.query(t, p) };
const leer = (f) => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8');
const cookieDe = (res) => res.headers['set-cookie'].find((c) => c.startsWith('sid='));

beforeAll(async () => {
  pg = new PGlite();
  for (const f of ['schema.sql', 'seed_catalogos.sql', 'seed_recomendaciones.sql', 'migracion_recomendaciones_v2.sql']) await pg.exec(leer(f));
  app = crearApp({ db, isProd: false, sessionSecret: 'secreto-de-prueba' });
  cat = (await request(app).get('/api/catalogos')).body;
  cookie = cookieDe(await request(app).post('/api/auth/registro').send({ nombre: 'A', correo: 'a@x.com', contrasena: 'clave-segura-1' }));
  cookie2 = cookieDe(await request(app).post('/api/auth/registro').send({ nombre: 'B', correo: 'b@x.com', contrasena: 'clave-segura-1' }));
});
afterAll(() => pg.close());

const cuerpo = () => ({
  num_personas: 3, litros_dia: 483.4, actividad_mayor: 'ducha', nivel: 'ALTO',
  respuestas: {
    ducha: { id_tipo_regadera: cat.regaderas[0].id, frecuencia_semanal: 7, duracion_min: 8 },
    lavado_ropa: { id_tipo_lavadora: cat.lavadoras[0].id, cargas_semana: 4 },
    lavado_trastes: { id_metodo_trastes: cat.trastes[0].id, frecuencia_diaria: 3, volumen_usuario_l: null },
    sanitario: { id_tipo_sanitario: cat.sanitarios[0].id, descargas_dia: 5 },
    riego: { id_metodo_riego: cat.riego[0].id, frecuencia_semanal: 2, duracion_min: 20, volumen_usuario_l: null },
  },
});

describe('GET /api/catalogos', () => {
  test('no ofrece pendientes ni ejemplos comerciales, salvo los que piden volumen', () => {
    for (const lista of [cat.regaderas, cat.lavadoras, cat.sanitarios]) {
      expect(lista.length).toBeGreaterThan(0);
      expect(lista.every((o) => o.litros_min !== null && o.origen !== 'FABRICANTE')).toBe(true);
    }
    expect(cat.trastes.filter((o) => o.pide_volumen)).toHaveLength(1);
    expect(cat.trastes.some((o) => o.origen === 'FABRICANTE')).toBe(false);
    expect(cat.riego.filter((o) => o.pide_volumen)).toHaveLength(1); // cubeta de jardín
    expect(cat.riego.every((o) => o.unidad === 'L/min' || o.pide_volumen)).toBe(true);
    expect(cat.referencias.some((r) => r.esquema === 'PROPUESTA_PROYECTO')).toBe(true);
    expect(cat.recomendaciones.length).toBe(19);
    // cada recomendación con cifra sabe a qué se refiere y a quién aplica
    expect(cat.recomendaciones.filter((r) => r.ahorro_max != null).every((r) => r.por_uso)).toBe(true);
    const acortar = cat.recomendaciones.filter((r) => r.texto === 'Acorta tu ducha 5 minutos.');
    expect(acortar.every((r) => Array.isArray(r.aplica_ids) && r.aplica_ids.length === 1)).toBe(true);
  });
});

describe('/api/estimaciones', () => {
  test('exige sesión', async () => {
    expect((await request(app).get('/api/estimaciones')).status).toBe(401);
    expect((await request(app).post('/api/estimaciones').send(cuerpo())).status).toBe(401);
  });
  test('guarda, lista y devuelve el detalle con las respuestas', async () => {
    const r = await request(app).post('/api/estimaciones').set('Cookie', cookie).send(cuerpo());
    expect(r.status).toBe(201);
    const lista = await request(app).get('/api/estimaciones').set('Cookie', cookie);
    expect(lista.body.estimaciones).toHaveLength(1);
    expect(Number(lista.body.estimaciones[0].litros_dia)).toBeCloseTo(483.4);
    const det = await request(app).get(`/api/estimaciones/${r.body.id_estimacion}`).set('Cookie', cookie);
    expect(det.status).toBe(200);
    expect(det.body.respuestas).toEqual(cuerpo().respuestas);
    const { rows } = await pg.query('SELECT litros_semana, litros_mes FROM estimaciones');
    expect(Number(rows[0].litros_semana)).toBeCloseTo(483.4 * 7, 1);
    expect(Number(rows[0].litros_mes)).toBeCloseTo(483.4 * 30, 1);
  });
  test('otro usuario no ve ni lee estimaciones ajenas', async () => {
    const lista = await request(app).get('/api/estimaciones').set('Cookie', cookie2);
    expect(lista.body.estimaciones).toHaveLength(0);
    const { rows } = await pg.query('SELECT id_estimacion FROM estimaciones LIMIT 1');
    expect((await request(app).get(`/api/estimaciones/${rows[0].id_estimacion}`).set('Cookie', cookie2)).status).toBe(404);
  });
  test('rechaza datos inválidos y opciones inexistentes sin dejar basura', async () => {
    const antes = (await pg.query('SELECT count(*)::int n FROM estimaciones')).rows[0].n;
    const malos = [
      { ...cuerpo(), num_personas: 0 },
      { ...cuerpo(), litros_dia: -5 },
      { ...cuerpo(), nivel: 'MUY ALTO' },
      { ...cuerpo(), respuestas: { ...cuerpo().respuestas, ducha: { id_tipo_regadera: 1, frecuencia_semanal: 'x', duracion_min: 5 } } },
      { ...cuerpo(), respuestas: { ...cuerpo().respuestas, riego: { id_metodo_riego: 999999, frecuencia_semanal: 1, duracion_min: 1 } } },
    ];
    for (const m of malos) expect((await request(app).post('/api/estimaciones').set('Cookie', cookie).send(m)).status).toBe(400);
    expect((await pg.query('SELECT count(*)::int n FROM estimaciones')).rows[0].n).toBe(antes);
  });
});

describe('/api/estimaciones/respuestas', () => {
  test('devuelve todas con respuestas, de la más vieja a la más nueva, solo del dueño', async () => {
    await request(app).post('/api/estimaciones').set('Cookie', cookie).send({ ...cuerpo(), litros_dia: 300 });
    const r = await request(app).get('/api/estimaciones/respuestas').set('Cookie', cookie);
    expect(r.status).toBe(200);
    expect(r.body.estimaciones.length).toBeGreaterThanOrEqual(2);
    const fechas = r.body.estimaciones.map((e) => new Date(e.fecha).getTime());
    expect([...fechas].sort((a, b) => a - b)).toEqual(fechas);
    expect(r.body.estimaciones[0].respuestas.ducha.id_tipo_regadera).toBe(cuerpo().respuestas.ducha.id_tipo_regadera);
    const ajeno = await request(app).get('/api/estimaciones/respuestas').set('Cookie', cookie2);
    expect(ajeno.body.estimaciones).toHaveLength(0);
    expect((await request(app).get('/api/estimaciones/respuestas')).status).toBe(401);
  });
});

describe('/api/meta', () => {
  test('sin meta al inicio, se guarda, se lee y se quita', async () => {
    expect((await request(app).get('/api/meta').set('Cookie', cookie)).body.meta).toBeNull();
    expect((await request(app).put('/api/meta').set('Cookie', cookie).send({ meta: 90 })).body.meta).toBe(90);
    expect((await request(app).get('/api/meta').set('Cookie', cookie)).body.meta).toBe(90);
    expect((await request(app).get('/api/meta').set('Cookie', cookie2)).body.meta).toBeNull(); // es por usuario
    expect((await request(app).put('/api/meta').set('Cookie', cookie).send({ meta: null })).body.meta).toBeNull();
  });
  test('rechaza valores fuera de rango y pide sesión', async () => {
    for (const meta of [5, 5000, '90', -1]) {
      expect((await request(app).put('/api/meta').set('Cookie', cookie).send({ meta })).status).toBe(400);
    }
    expect((await request(app).put('/api/meta').send({ meta: 90 })).status).toBe(401);
  });
});
