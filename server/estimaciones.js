const express = require('express');
const { requiereSesion } = require('./auth/sesion');

const ACTIVIDADES = ['ducha', 'lavado_ropa', 'lavado_trastes', 'sanitario', 'riego'];
const NIVELES = ['BAJO', 'MODERADO', 'ALTO'];

const num = (v, { max = 100000, positivo = false } = {}) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max && (!positivo || v > 0);
const idOk = (v) => Number.isInteger(v) && v > 0;

function validar(b) {
  if (!b || typeof b !== 'object') return 'Cuerpo inválido';
  if (!Number.isInteger(b.num_personas) || b.num_personas < 1 || b.num_personas > 50) return 'Número de personas inválido (1 a 50)';
  if (!num(b.litros_dia, { max: 1e6 })) return 'Consumo diario inválido';
  if (b.actividad_mayor != null && !ACTIVIDADES.includes(b.actividad_mayor)) return 'Actividad mayor inválida';
  if (b.nivel != null && !NIVELES.includes(b.nivel)) return 'Nivel inválido';
  const r = b.respuestas;
  if (!r || typeof r !== 'object') return 'Faltan las respuestas del cuestionario';
  const { ducha: d, lavado_ropa: l, lavado_trastes: t, sanitario: s, riego: g } = r;
  if (!d || !idOk(d.id_tipo_regadera) || !num(d.frecuencia_semanal, { max: 100 }) || !num(d.duracion_min, { max: 600 })) return 'Respuestas de ducha inválidas';
  if (!l || !idOk(l.id_tipo_lavadora) || !num(l.cargas_semana, { max: 200 })) return 'Respuestas de lavadora inválidas';
  if (!t || !idOk(t.id_metodo_trastes) || !num(t.frecuencia_diaria, { max: 100 }) || (t.volumen_usuario_l != null && !num(t.volumen_usuario_l, { max: 2000, positivo: true }))) return 'Respuestas de trastes inválidas';
  if (!s || !idOk(s.id_tipo_sanitario) || !num(s.descargas_dia, { max: 100 })) return 'Respuestas de sanitario inválidas';
  if (!g || !idOk(g.id_metodo_riego) || !num(g.frecuencia_semanal, { max: 100 }) || !num(g.duracion_min, { max: 1440 }) || (g.volumen_usuario_l != null && !num(g.volumen_usuario_l, { max: 2000, positivo: true }))) return 'Respuestas de riego inválidas';
  return null;
}

const SELECT_DETALLE = `SELECT e.id_estimacion, e.fecha, e.num_personas, e.litros_dia, e.actividad_mayor, e.nivel,
                d.id_tipo_regadera, d.frecuencia_semanal AS d_frec, d.duracion_min AS d_dur,
                l.id_tipo_lavadora, l.cargas_semana,
                t.id_metodo_trastes, t.frecuencia_diaria, t.volumen_usuario_l AS t_vol,
                s.id_tipo_sanitario, s.descargas_dia,
                g.id_metodo_riego, g.frecuencia_semanal AS g_frec, g.duracion_min AS g_dur, g.volumen_usuario_l AS g_vol
           FROM estimaciones e
           JOIN ducha d USING (id_estimacion) JOIN lavado_ropa l USING (id_estimacion)
           JOIN lavado_trastes t USING (id_estimacion) JOIN descarga_sanitario s USING (id_estimacion)
           JOIN riego g USING (id_estimacion)`;

const n = (v) => (v == null ? null : Number(v));
function aDetalle(r) {
  return {
    id_estimacion: r.id_estimacion, fecha: r.fecha, num_personas: r.num_personas,
    litros_dia: n(r.litros_dia), actividad_mayor: r.actividad_mayor, nivel: r.nivel,
    respuestas: {
      ducha: { id_tipo_regadera: r.id_tipo_regadera, frecuencia_semanal: n(r.d_frec), duracion_min: n(r.d_dur) },
      lavado_ropa: { id_tipo_lavadora: r.id_tipo_lavadora, cargas_semana: n(r.cargas_semana) },
      lavado_trastes: { id_metodo_trastes: r.id_metodo_trastes, frecuencia_diaria: n(r.frecuencia_diaria), volumen_usuario_l: n(r.t_vol) },
      sanitario: { id_tipo_sanitario: r.id_tipo_sanitario, descargas_dia: n(r.descargas_dia) },
      riego: { id_metodo_riego: r.id_metodo_riego, frecuencia_semanal: n(r.g_frec), duracion_min: n(r.g_dur), volumen_usuario_l: n(r.g_vol) },
    },
  };
}

module.exports = function crearRutasEstimaciones({ db, sessionSecret }) {
  const router = express.Router();
  router.use(requiereSesion({ db, secret: sessionSecret }));

  // Guarda una estimación con las respuestas de las cinco actividades.
  router.post('/', async (req, res, next) => {
    let idEst = null;
    try {
      const b = req.body;
      const error = validar(b);
      if (error) return res.status(400).json({ error });
      const { ducha: d, lavado_ropa: l, lavado_trastes: t, sanitario: s, riego: g } = b.respuestas;
      const dia = Math.round(b.litros_dia * 100) / 100;

      const e = await db.query(
        `INSERT INTO estimaciones (id_usuario, num_personas, litros_dia, litros_semana, litros_mes, actividad_mayor, nivel)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id_estimacion, fecha`,
        [req.usuario.id_usuario, b.num_personas, dia, dia * 7, dia * 30, b.actividad_mayor ?? null, b.nivel ?? null]
      );
      idEst = e.rows[0].id_estimacion;
      await db.query('INSERT INTO ducha (id_estimacion,id_tipo_regadera,frecuencia_semanal,duracion_min) VALUES ($1,$2,$3,$4)',
        [idEst, d.id_tipo_regadera, d.frecuencia_semanal, d.duracion_min]);
      await db.query('INSERT INTO lavado_ropa (id_estimacion,id_tipo_lavadora,cargas_semana) VALUES ($1,$2,$3)',
        [idEst, l.id_tipo_lavadora, l.cargas_semana]);
      await db.query('INSERT INTO lavado_trastes (id_estimacion,id_metodo_trastes,frecuencia_diaria,volumen_usuario_l) VALUES ($1,$2,$3,$4)',
        [idEst, t.id_metodo_trastes, t.frecuencia_diaria, t.volumen_usuario_l ?? null]);
      await db.query('INSERT INTO descarga_sanitario (id_estimacion,id_tipo_sanitario,descargas_dia) VALUES ($1,$2,$3)',
        [idEst, s.id_tipo_sanitario, s.descargas_dia]);
      await db.query('INSERT INTO riego (id_estimacion,id_metodo_riego,frecuencia_semanal,duracion_min,volumen_usuario_l) VALUES ($1,$2,$3,$4,$5)',
        [idEst, g.id_metodo_riego, g.frecuencia_semanal, g.duracion_min, g.volumen_usuario_l ?? null]);
      res.status(201).json({ id_estimacion: idEst, fecha: e.rows[0].fecha });
    } catch (err) {
      // Sin transacción: si falla a medias, se borra la estimación (las tablas hijas caen en cascada).
      if (idEst) await db.query('DELETE FROM estimaciones WHERE id_estimacion = $1', [idEst]).catch(() => {});
      if (err.code === '23503') return res.status(400).json({ error: 'Alguna opción del catálogo no existe' });
      next(err);
    }
  });

  // Historial del usuario (RF-12).
  router.get('/', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT id_estimacion, fecha, num_personas, litros_dia, actividad_mayor, nivel
           FROM estimaciones WHERE id_usuario = $1 ORDER BY fecha DESC, id_estimacion DESC`,
        [req.usuario.id_usuario]
      );
      res.json({ estimaciones: rows });
    } catch (err) {
      next(err);
    }
  });

  // Todas las estimaciones con sus respuestas, de la más vieja a la más nueva (avance por actividad).
  router.get('/respuestas', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `${SELECT_DETALLE} WHERE e.id_usuario = $1 ORDER BY e.fecha ASC, e.id_estimacion ASC LIMIT 200`,
        [req.usuario.id_usuario]
      );
      res.json({ estimaciones: rows.map(aDetalle) });
    } catch (err) {
      next(err);
    }
  });

  // Detalle con las respuestas (solo del dueño).
  router.get('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(404).json({ error: 'No encontrada' });
      const { rows } = await db.query(
        `${SELECT_DETALLE} WHERE e.id_estimacion = $1 AND e.id_usuario = $2`,
        [id, req.usuario.id_usuario]
      );
      if (!rows.length) return res.status(404).json({ error: 'No encontrada' });
      res.json(aDetalle(rows[0]));
    } catch (err) {
      next(err);
    }
  });

  return router;
};
