const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');
const crearApp = require('../app');

let pg, app;
// Adaptador: PGlite con la misma interfaz { query } que usa server/db.js.
const db = { query: (t, p) => pg.query(t, p) };

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  app = crearApp({ db, isProd: false, sessionSecret: 'secreto-de-prueba' });
});
afterAll(() => pg.close());

const datos = { nombre: 'Luis', correo: 'Luis@Correo.com', contrasena: 'clave-segura-1' };
const cookieDe = (res) => (res.headers['set-cookie'] || []).find((c) => c.startsWith('sid='));

describe('registro', () => {
  test('crea usuario, guarda hash bcrypt y abre sesión con cookie httpOnly', async () => {
    const res = await request(app).post('/api/auth/registro').send(datos);
    expect(res.status).toBe(201);
    expect(res.body.usuario).toMatchObject({ nombre: 'Luis', correo: 'luis@correo.com' });
    expect(res.body.usuario.contrasena_hash).toBeUndefined();
    expect(cookieDe(res)).toMatch(/HttpOnly/i);
    const { rows } = await pg.query('SELECT contrasena_hash FROM usuarios');
    expect(rows[0].contrasena_hash).toMatch(/^\$2[aby]\$/);
    expect(rows[0].contrasena_hash).not.toContain(datos.contrasena);
  });
  test('correo repetido (sin importar mayúsculas) responde 409', async () => {
    const res = await request(app).post('/api/auth/registro').send({ ...datos, correo: 'LUIS@correo.COM' });
    expect(res.status).toBe(409);
  });
  test.each([
    [{ ...datos, nombre: '  ' }],
    [{ ...datos, correo: 'no-es-correo' }],
    [{ ...datos, contrasena: 'corta' }],
    [{ ...datos, contrasena: 'a'.repeat(73) }],
    [{ ...datos, contrasena: 12345678 }],
    [{}],
  ])('datos inválidos responden 400 (%j)', async (body) => {
    const res = await request(app).post('/api/auth/registro').send(body);
    expect(res.status).toBe(400);
  });
  test('JSON mal formado responde 400', async () => {
    const res = await request(app).post('/api/auth/registro').set('Content-Type', 'application/json').send('{malo');
    expect(res.status).toBe(400);
  });
});

describe('login, me y logout', () => {
  test('login correcto abre sesión y /me devuelve al usuario', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: 'luis@correo.com', contrasena: datos.contrasena });
    expect(res.status).toBe(200);
    const cookie = cookieDe(res);
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body.usuario.correo).toBe('luis@correo.com');
  });
  test('el token no se guarda tal cual en la base', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: datos.correo, contrasena: datos.contrasena });
    const token = cookieDe(res).split(';')[0].slice(4);
    const { rows } = await pg.query('SELECT token_hash FROM sesiones');
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
  });
  test('contraseña incorrecta y correo inexistente dan el mismo 401', async () => {
    const a = await request(app).post('/api/auth/login').send({ correo: datos.correo, contrasena: 'incorrecta-123' });
    const b = await request(app).post('/api/auth/login').send({ correo: 'nadie@x.com', contrasena: 'incorrecta-123' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });
  test('/me sin cookie o con token falso responde 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Cookie', 'sid=falso')).status).toBe(401);
  });
  test('sesión expirada responde 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: datos.correo, contrasena: datos.contrasena });
    const cookie = cookieDe(res);
    await pg.query("UPDATE sesiones SET expira_en = now() - interval '1 minute'");
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
  });
  test('logout borra la sesión en la base', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: datos.correo, contrasena: datos.contrasena });
    const cookie = cookieDe(res);
    expect((await request(app).post('/api/auth/logout').set('Cookie', cookie)).status).toBe(200);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
  });
  test('tras 5 fallos seguidos responde 429', async () => {
    const mal = { correo: 'otro@x.com', contrasena: 'incorrecta-123' };
    for (let i = 0; i < 5; i++) await request(app).post('/api/auth/login').send(mal);
    expect((await request(app).post('/api/auth/login').send(mal)).status).toBe(429);
  });
});

test('la cookie de producción exige HTTPS y no está disponible a JavaScript', async () => {
  const prod = crearApp({ db, isProd: true, sessionSecret: 'secreto-de-prueba' });
  const res = await request(prod).post('/api/auth/registro')
    .send({ nombre: 'Producción', correo: 'produccion@example.test', contrasena: 'clave-de-prueba' });
  expect(res.status).toBe(201);
  expect(cookieDe(res)).toMatch(/; Secure(?:;|$)/);
  expect(cookieDe(res)).toMatch(/; HttpOnly(?:;|$)/);
  expect(cookieDe(res)).toMatch(/; SameSite=Lax(?:;|$)/);
});

test('rutas /api desconocidas responden JSON 404', async () => {
  const res = await request(app).get('/api/no-existe');
  expect(res.status).toBe(404);
  expect(res.body.error).toBeDefined();
});
