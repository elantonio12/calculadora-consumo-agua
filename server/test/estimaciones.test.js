const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');
const crearApp = require('../app');

let pg, app, cat, cookie, cookie2;
const db = { query: (t, p) => pg.query(t, p), transaction: (fn) => pg.transaction(fn) };
const leer = (f) => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8');
const cookieDe = (res) => res.headers['set-cookie'].find((c) => c.startsWith('sid='));

beforeAll(async () => {
  pg = new PGlite();
  for (const f of ['schema.sql', 'seed_catalogos.sql', 'seed_recomendaciones.sql', 'migracion_recomendaciones_v2.sql', 'migracion_motor_v3.sql', 'migracion_metas.sql', 'migracion_coeficientes_v4.sql']) await pg.exec(leer(f));
  app = crearApp({ db, isProd: false, sessionSecret: 'secreto-de-prueba' });
  cat = (await request(app).get('/api/catalogos')).body;
  cookie = cookieDe(await request(app).post('/api/auth/registro').send({ nombre: 'A', correo: 'a@x.com', contrasena: 'clave-segura-1' }));
  cookie2 = cookieDe(await request(app).post('/api/auth/registro').send({ nombre: 'B', correo: 'b@x.com', contrasena: 'clave-segura-1' }));
}, 20000);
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
  test('distingue datos medidos, referencias, modelos comerciales explícitos y OMS 2020', () => {
    for (const lista of [cat.regaderas, cat.sanitarios]) {
      expect(lista.length).toBeGreaterThan(0);
      expect(lista.every((o) => o.litros_min !== null && o.origen !== 'FABRICANTE')).toBe(true);
    }
    expect(cat.trastes.filter((o) => o.pide_volumen)).toHaveLength(1);
    expect(cat.trastes.some((o) => o.origen === 'FABRICANTE')).toBe(false);
    expect(cat.riego.filter((o) => o.pide_volumen)).toHaveLength(2);
    expect(cat.riego.every((o) => o.litros_min !== null || o.medicion)).toBe(true);
    expect(cat.lavadoras.some((o) => o.medicion && o.litros_min === null)).toBe(true);
    expect([...cat.lavadoras, ...cat.riego].filter((o) => o.origen === 'FABRICANTE').every((o) => o.modelo_publicado)).toBe(true);
    expect(cat.referencias.filter((r) => r.esquema === 'OMS_2020')).toHaveLength(4);
    expect(cat.referencias.some((r) => r.esquema === 'PROPUESTA_PROYECTO')).toBe(true);
    expect(cat.recomendaciones.length).toBe(20);
    expect(cat.recomendaciones.find((o) => o.escenario === 'MICROIRRIGACION')).toMatchObject({ aplica_ids: cat.riego.filter((o) => o.aspersion_convencional).map((o) => o.id) });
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
    const previo = await request(app).post('/api/calcular').send(cuerpo());
    expect(previo.status).toBe(200);
    expect(previo.body.litros_dia).not.toBe(483.4);
    const r = await request(app).post('/api/estimaciones').set('Cookie', cookie).send(cuerpo());
    expect(r.status).toBe(201);
    const lista = await request(app).get('/api/estimaciones').set('Cookie', cookie);
    expect(lista.body.estimaciones).toHaveLength(1);
    expect(Number(lista.body.estimaciones[0].litros_dia)).toBeCloseTo(previo.body.litros_dia);
    const det = await request(app).get(`/api/estimaciones/${r.body.id_estimacion}`).set('Cookie', cookie);
    expect(det.status).toBe(200);
    expect(det.body.respuestas).toEqual(cuerpo().respuestas);
    const { rows } = await pg.query('SELECT litros_semana, litros_mes FROM estimaciones');
    expect(Number(rows[0].litros_semana)).toBeCloseTo(previo.body.litros_dia * 7, 1);
    expect(Number(rows[0].litros_mes)).toBeCloseTo(previo.body.litros_dia * 30, 1);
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
      { ...cuerpo(), criterio: 'MUY ALTO' },
      { ...cuerpo(), respuestas: { ...cuerpo().respuestas, ducha: { id_tipo_regadera: 1, frecuencia_semanal: 'x', duracion_min: 5 } } },
      { ...cuerpo(), respuestas: { ...cuerpo().respuestas, riego: { id_metodo_riego: 999999, frecuencia_semanal: 1, duracion_min: 1 } } },
    ];
    for (const m of malos) expect((await request(app).post('/api/estimaciones').set('Cookie', cookie).send(m)).status).toBe(400);
    expect((await pg.query('SELECT count(*)::int n FROM estimaciones')).rows[0].n).toBe(antes);
  });
});

describe('motor definitivo', () => {
  const crear = (datos) => request(app).post('/api/estimaciones').set('Cookie', cookie).send(datos);
  const calcular = (datos) => request(app).post('/api/calcular').send(datos);
  const detalle = (id, sesion = cookie) => request(app).get('/api/estimaciones/' + id).set('Cookie', sesion);
  const editar = (id, datos, sesion = cookie) => request(app).put('/api/estimaciones/' + id).set('Cookie', sesion).send(datos);

  test('publica rangos, aplica el criterio y distingue las dos descargas', async () => {
    const datos = cuerpo();
    datos.respuestas.sanitario = {
      id_tipo_sanitario: cat.sanitarios.find((s) => s.doble_descarga).id,
      descargas_reducidas_dia: 3, descargas_completas_dia: 2,
    };
    const r = await calcular({ ...datos, criterio: 'maximo' });
    expect(r.status).toBe(200);
    const sanitario = 3 * (3 * 4.2 + 2 * 6);
    expect(r.body.periodos.dia.porActividad.sanitario).toEqual({ minimo: sanitario, medio: sanitario, maximo: sanitario });
    expect(r.body.periodos.dia.porActividad.ducha.minimo).toBeLessThan(r.body.porActividad.ducha);
    expect(r.body.periodos.semana.total.maximo).toBeCloseTo(r.body.litros_dia * 7);
    expect(r.body.periodos.mes.total.maximo).toBeCloseTo(r.body.litros_dia * 30);
    const guardada = await crear(datos);
    expect(guardada.status).toBe(201);
    const d = await detalle(guardada.body.id_estimacion);
    expect(d.body.respuestas.sanitario).toMatchObject({ descargas_reducidas_dia: 3, descargas_completas_dia: 2 });
    delete datos.respuestas.sanitario.descargas_completas_dia;
    expect((await calcular(datos)).status).toBe(400);
  });

  test('ignora totales manipulados, conserva el identificador y protege la edición', async () => {
    const datos = {
      ...cuerpo(), litros_dia: -70, litros_semana: 0, litros_mes: 0, por_persona: 0,
      actividad_mayor: 'falsa', nivel: 'falso', resultado: { litros_dia: 0 }, periodos: { dia: { total: 0 } },
    };
    const creada = await crear(datos);
    expect(creada.status).toBe(201);
    expect(creada.body.resultado).toEqual((await calcular(datos)).body);
    expect(creada.body.resultado.litros_dia).toBeGreaterThan(0);
    expect(creada.body.resultado.actividad_mayor).not.toBe('falsa');
    expect(creada.body.resultado.nivel).not.toBe('falso');
    const id = creada.body.id_estimacion;
    const editada = { ...datos, criterio: 'minimo' };
    expect((await editar(id, editada, cookie2)).status).toBe(404);
    expect((await request(app).put('/api/estimaciones/' + id).send(editada)).status).toBe(401);
    const r = await editar(id, editada);
    expect(r.status).toBe(200);
    expect(r.body.id_estimacion).toBe(id);
    expect(r.body.fecha).toBe(creada.body.fecha);
    expect(r.body.resultado).toEqual((await calcular(editada)).body);
    expect((await detalle(id)).body.resultado).toEqual(r.body.resultado);
  });

  test('los reintentos concurrentes con la misma clave devuelven un solo registro', async () => {
    const datos = { ...cuerpo(), clave_guardado: '8aa5f9aa-a1af-41f3-b22a-a77060a07ae1' };
    const [a, b] = await Promise.all([crear(datos), crear(datos)]);
    expect([a.status, b.status].sort()).toEqual([200, 201]);
    expect(a.body.id_estimacion).toBe(b.body.id_estimacion);
    const { rows } = await pg.query('SELECT count(*)::int AS n FROM estimaciones WHERE clave_guardado=$1', [datos.clave_guardado]);
    expect(rows[0].n).toBe(1);
  });

  test('mantiene la copia histórica al cambiar el catálogo y conserva filas antiguas sin rangos', async () => {
    const creada = await crear(cuerpo());
    expect(creada.status).toBe(201);
    const id = creada.body.id_estimacion;
    const regadera = cat.regaderas[0];
    await pg.query('UPDATE tipo_regadera SET litros_max=litros_max+2 WHERE id_tipo_regadera=$1', [regadera.id]);
    try {
      expect((await calcular(cuerpo())).body.litros_dia).not.toBe(creada.body.resultado.litros_dia);
      expect((await detalle(id)).body.resultado).toEqual(creada.body.resultado);
    } finally {
      await pg.query('UPDATE tipo_regadera SET litros_max=$1 WHERE id_tipo_regadera=$2', [regadera.litros_max, regadera.id]);
    }
    await pg.query('UPDATE estimaciones SET criterio=NULL, resultado=NULL, litros_dia=100, litros_semana=701, litros_mes=3001 WHERE id_estimacion=$1', [id]);
    expect((await detalle(id)).body).toMatchObject({ criterio: null, resultado: null, litros_dia: 100, litros_semana: 701, litros_mes: 3001 });
  });

  test('revierte el alta y la edición completas si falla la última respuesta', async () => {
    const datos = cuerpo();
    const creada = await crear(datos);
    expect(creada.status).toBe(201);
    const id = creada.body.id_estimacion;
    const anterior = (await detalle(id)).body;
    const contar = async () => (await pg.query(
      'SELECT (SELECT count(*) FROM estimaciones) AS estimaciones, (SELECT count(*) FROM ducha) AS duchas'
    )).rows[0];
    const antes = await contar();
    datos.respuestas.ducha.duracion_min = 11;
    datos.respuestas.riego.duracion_min = 27;
    await pg.exec('ALTER TABLE riego ADD CONSTRAINT fallo_prueba CHECK (duracion_min <> 27)');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect((await crear(datos)).status).toBe(500);
      expect((await editar(id, datos)).status).toBe(500);
      expect(await contar()).toEqual(antes);
      expect((await detalle(id)).body).toEqual(anterior);
    } finally {
      log.mockRestore();
      await pg.exec('ALTER TABLE riego DROP CONSTRAINT fallo_prueba');
    }
  });

  test('calcula y guarda un método de riego con coeficiente por uso', async () => {
    const { rows: [metodo] } = await pg.query(`
      INSERT INTO metodo_riego (nombre, uso, unidad, litros_min, litros_max, fuente)
      VALUES ('Método de prueba por uso', 'jardin', 'L/uso', 12, 18, 'Fixture de integración')
      RETURNING id_metodo_riego
    `);
    const datos = cuerpo();
    datos.respuestas.riego = { ...metodo, frecuencia_semanal: 7 };
    const guardada = await crear(datos);
    expect(guardada.status).toBe(201);
    expect(guardada.body.resultado.porActividad.riego).toBe(15);
    expect((await detalle(guardada.body.id_estimacion)).body.respuestas.riego.duracion_min).toBe(0);
    datos.respuestas.riego.duracion_min = 3;
    expect((await calcular(datos)).status).toBe(400);
  });

  test('rechaza entradas incoherentes y métodos sin coeficiente', async () => {
    const datos = cuerpo();
    const malos = [
      { ...datos, num_personas: '3' },
      { ...datos, respuestas: { ...datos.respuestas, ducha: { ...datos.respuestas.ducha, duracion_min: 1.001 } } },
      { ...datos, respuestas: { ...datos.respuestas, sanitario: { ...datos.respuestas.sanitario, descargas_reducidas_dia: 2 } } },
      { ...datos, respuestas: { ...datos.respuestas, lavado_trastes: {
        ...datos.respuestas.lavado_trastes, id_metodo_trastes: cat.trastes.find((t) => t.pide_volumen).id,
      } } },
    ];
    for (const malo of malos) expect((await calcular(malo)).status).toBe(400);
  });
});

describe('/api/estimaciones/respuestas', () => {
  test('devuelve todas con respuestas, de la más vieja a la más nueva, solo del dueño', async () => {
    const alta = await request(app).post('/api/estimaciones').set('Cookie', cookie).send(cuerpo());
    expect(alta.status).toBe(201);
    const r = await request(app).get('/api/estimaciones/respuestas').set('Cookie', cookie);
    expect(r.status).toBe(200);
    expect(r.body.estimaciones.length).toBeGreaterThanOrEqual(2);
    const fechas = r.body.estimaciones.map((e) => new Date(e.fecha).getTime());
    expect([...fechas].sort((a, b) => a - b)).toEqual(fechas);
    const fila = r.body.estimaciones.find((e) => e.id_estimacion === alta.body.id_estimacion);
    expect(fila.respuestas.ducha.id_tipo_regadera).toBe(cuerpo().respuestas.ducha.id_tipo_regadera);
    expect(fila.resultado).toEqual(alta.body.resultado);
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

describe('coeficientes documentados y mediciones propias', () => {
  const calcular = (datos) => request(app).post('/api/calcular').send(datos);
  const id = (lista, prefijo) => lista.find((o) => o.nombre.startsWith(prefijo)).id;
  test('reproduce los casos documentados y separa las referencias de servicio', async () => {
    const casos = [
      ['GEKA 51.5300,', 10, 2, {}, [340, 470, 600]],
      ['Aspersor Hunter SRM (familia', 10, 2, { cantidad_dispositivos: 2 }, [56, 362, 668]],
      ['Rain Bird Xeri-Bug XB-10PC', 30, 3, { cantidad_dispositivos: 10 }, [60, 60, 60]],
    ];
    for (const [modelo, duracion_min, frecuencia_semanal, campos, semanal] of casos) {
      const datos = cuerpo();
      datos.respuestas.riego = { id_metodo_riego: id(cat.riego, modelo), duracion_min, frecuencia_semanal, ...campos };
      datos.respuestas.lavado_ropa.id_tipo_lavadora = id(cat.lavadoras, 'Euromaid ETTW800');
      const { status, body } = await calcular(datos);
      expect(status).toBe(200);
      const { minimo, medio, maximo } = body.periodos.semana.porActividad.riego;
      [minimo, medio, maximo].forEach((v, i) => expect(v).toBeCloseTo(semanal[i]));
      expect(body.periodos.semana.porActividad.lavado_ropa.medio).toBeCloseTo(444);
      expect(body.referenciasServicio.every((r) => r.esquema === 'OMS_2020')).toBe(true);
      expect(body.umbrales).toEqual({ bajoMax: 50, moderadoMax: 100 });
    }
  });
  test('usa kg de carga, mediciones y caudal total sin duplicar emisores', async () => {
    const datos = cuerpo();
    datos.respuestas.lavado_ropa = { id_tipo_lavadora: id(cat.lavadoras, 'Semiautomáticas de impulsor'), cargas_semana: 1, kg_por_ciclo: 4 };
    datos.respuestas.riego = { id_metodo_riego: id(cat.riego, 'Aspersión con caudal total'), duracion_min: 10,
      frecuencia_semanal: 2, caudal_min_usuario: 9, caudal_max_usuario: 15 };
    const r = await calcular(datos);
    expect(r.status).toBe(200);
    const ropa = r.body.periodos.semana.porActividad.lavado_ropa;
    expect(ropa.minimo).toBeCloseTo(40.92);
    expect(ropa.medio).toBeCloseTo(64.26);
    expect(ropa.maximo).toBeCloseTo(87.6);
    const riego = r.body.periodos.semana.porActividad.riego;
    expect(riego.minimo).toBeCloseTo(180);
    expect(riego.medio).toBeCloseTo(240);
    expect(riego.maximo).toBeCloseTo(300);
    datos.respuestas.riego.cantidad_dispositivos = 2;
    expect((await calcular(datos)).status).toBe(400);
    delete datos.respuestas.riego.cantidad_dispositivos;
    datos.respuestas.riego.caudal_max_usuario = 1;
    expect((await calcular(datos)).status).toBe(400);
    datos.respuestas.lavado_ropa = { id_tipo_lavadora: cat.lavadoras.find((o) => o.medicion).id, cargas_semana: 2 };
    expect((await calcular(datos)).status).toBe(400);
  });
  test('persiste y edita los grupos mixtos y volúmenes medidos con el mismo ID', async () => {
    const datos = cuerpo();
    datos.respuestas.riego = { id_metodo_riego: id(cat.riego, 'Goteo con emisores de caudales distintos'),
      duracion_min: 30, frecuencia_semanal: 2, grupos_emisores: [{ cantidad: 4, caudal_l_h: 2 }, { cantidad: 5, caudal_l_h: 8 }] };
    datos.respuestas.lavado_ropa = { id_tipo_lavadora: cat.lavadoras.find((o) => o.medicion).id, cargas_semana: 4, litros_ciclo_usuario: 70 };
    const alta = await request(app).post('/api/estimaciones').set('Cookie', cookie).send(datos);
    expect(alta.status).toBe(201);
    expect(alta.body.resultado.periodos.semana.porActividad.riego.medio).toBeCloseTo(48);
    const ruta = '/api/estimaciones/' + alta.body.id_estimacion;
    const detalle = await request(app).get(ruta).set('Cookie', cookie);
    expect(detalle.body.respuestas.riego.grupos_emisores).toEqual(datos.respuestas.riego.grupos_emisores);
    expect(detalle.body.respuestas.lavado_ropa.litros_ciclo_usuario).toBe(70);
    datos.respuestas.riego.grupos_emisores[0].cantidad = 1.5;
    expect((await calcular(datos)).status).toBe(400);
    datos.respuestas.riego.grupos_emisores[0].cantidad = 2;
    const editada = await request(app).put(ruta).set('Cookie', cookie).send(datos);
    expect(editada.status).toBe(200);
    expect(editada.body.id_estimacion).toBe(alta.body.id_estimacion);
    expect(editada.body.resultado.periodos.semana.porActividad.riego.medio).toBeCloseTo(44);
  });
});

describe('DELETE /api/estimaciones/:id', () => {
  test('borra solo las propias, con sus respuestas, y pide sesión', async () => {
    const r = await request(app).post('/api/estimaciones').set('Cookie', cookie).send(cuerpo());
    expect(r.status).toBe(201);
    const id = r.body.id_estimacion;
    expect((await request(app).delete(`/api/estimaciones/${id}`)).status).toBe(401);
    expect((await request(app).delete(`/api/estimaciones/${id}`).set('Cookie', cookie2)).status).toBe(404); // ajena
    const borrada = await request(app).delete(`/api/estimaciones/${id}`).set('Cookie', cookie);
    expect(borrada.status).toBe(200);
    expect((await request(app).get(`/api/estimaciones/${id}`).set('Cookie', cookie)).status).toBe(404);
    for (const tabla of ['ducha', 'lavado_ropa', 'lavado_trastes', 'descarga_sanitario', 'riego']) {
      expect((await pg.query(`SELECT count(*)::int n FROM ${tabla} WHERE id_estimacion = $1`, [id])).rows[0].n).toBe(0);
    }
    expect((await request(app).delete(`/api/estimaciones/${id}`).set('Cookie', cookie)).status).toBe(404); // ya no existe
    expect((await request(app).delete('/api/estimaciones/abc').set('Cookie', cookie)).status).toBe(404);
  });
});
