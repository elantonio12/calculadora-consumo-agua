const express = require('express');
const { requiereSesion } = require('./auth/sesion');
const { calcularSolicitud, responderError } = require('./calcular');

const ID = /^[1-9]\d*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const noEncontrada = (res) => res.status(404).json({ error: 'No encontrada' });

async function guardarRespuestas(tx, id, f, cat) {
  const d = f.ducha, l = f.ropa, t = f.trastes, s = f.sanitario, g = f.riego;
  const doble = cat.sanitarios.find((o) => o.id === s.tipo).doble_descarga;
  const tarja = cat.trastes.find((o) => o.id === t.metodo).pide_volumen;
  const metodoRiego = cat.riego.find((o) => o.id === g.metodo);
  const cubeta = metodoRiego.pide_volumen;
  const respuestas = [
    ['ducha', { id_tipo_regadera: d.regadera, frecuencia_semanal: d.frecuencia, duracion_min: d.duracion }],
    ['lavado_ropa', { id_tipo_lavadora: l.tipo, cargas_semana: l.cargas, litros_ciclo_usuario: l.volumen, kg_por_ciclo: l.kg }],
    ['lavado_trastes', { id_metodo_trastes: t.metodo, frecuencia_diaria: t.veces, volumen_usuario_l: tarja ? t.volumen : null }],
    ['descarga_sanitario', { id_tipo_sanitario: s.tipo, descargas_dia: doble ? s.reducidas + s.completas : s.descargas,
      descargas_reducidas_dia: doble ? s.reducidas : null, descargas_completas_dia: doble ? s.completas : null }],
    ['riego', { id_metodo_riego: g.metodo, frecuencia_semanal: g.veces, duracion_min: cubeta || metodoRiego.unidad === 'L/uso' ? 0 : g.duracion,
      volumen_usuario_l: cubeta ? g.volumen : null, caudal_min_usuario: g.caudalMin, caudal_max_usuario: g.caudalMax,
      cantidad_dispositivos: g.cantidad, grupos_emisores: g.grupos == null ? null : JSON.stringify(g.grupos.map(({ cantidad, caudal }) => ({ cantidad, caudal_l_h: caudal }))) }],
  ];
  for (const [tabla, datos] of respuestas) {
    const columnas = Object.keys(datos);
    await tx.query(
      'INSERT INTO ' + tabla + ' (id_estimacion, ' + columnas.join(', ') + ') VALUES ($1, ' +
      columnas.map((_, i) => '$' + (i + 2)).join(', ') + ') ON CONFLICT (id_estimacion) DO UPDATE SET ' +
      columnas.map((c) => c + ' = EXCLUDED.' + c).join(', '),
      [id, ...Object.values(datos)]
    );
  }
}

const SELECT_DETALLE = `SELECT e.id_estimacion, e.fecha, e.num_personas, e.litros_dia::float8, e.litros_semana::float8,
                e.litros_mes::float8, e.actividad_mayor, e.nivel, e.criterio, e.resultado,
                jsonb_build_object(
                  'ducha', to_jsonb(d) - 'id_ducha' - 'id_estimacion',
                  'lavado_ropa', (to_jsonb(l) - 'id_lavado_ropa' - 'id_estimacion') -
                    ARRAY(SELECT k FROM jsonb_each(to_jsonb(l)) AS campo(k, v) WHERE v = 'null'::jsonb),
                  'lavado_trastes', to_jsonb(t) - 'id_lavado_trastes' - 'id_estimacion',
                  'sanitario', jsonb_strip_nulls(to_jsonb(s) - 'id_descarga' - 'id_estimacion'),
                  'riego', (to_jsonb(g) - 'id_riego' - 'id_estimacion') -
                    ARRAY(SELECT k FROM jsonb_each(to_jsonb(g)) AS campo(k, v)
                          WHERE v = 'null'::jsonb AND k <> 'volumen_usuario_l')
                ) AS respuestas
           FROM estimaciones e
           LEFT JOIN ducha d USING (id_estimacion)
           LEFT JOIN lavado_ropa l USING (id_estimacion)
           LEFT JOIN lavado_trastes t USING (id_estimacion)
           LEFT JOIN descarga_sanitario s USING (id_estimacion)
           LEFT JOIN riego g USING (id_estimacion)`;

module.exports = function crearRutasEstimaciones({ db, sessionSecret }) {
  const router = express.Router();
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
  router.use(requiereSesion({ db, secret: sessionSecret }));
  router.param('id', (req, res, next, id) => {
    if (!ID.test(id) || Number(id) > 2147483647) return noEncontrada(res);
    next();
  });

  function guardar(edicion) {
    return async (req, res, next) => {
      const usuario = req.usuario.id_usuario;
      const id = edicion ? Number(req.params.id) : null;
      const clave = edicion ? null : req.body?.clave_guardado ?? null;
      if (clave != null && (typeof clave !== 'string' || !UUID.test(clave))) {
        return res.status(400).json({ error: 'Clave de guardado inválida' });
      }
      try {
        const guardada = await db.transaction(async (tx) => {
          if (edicion) {
            const propia = await tx.query(
              'SELECT id_estimacion FROM estimaciones WHERE id_estimacion = $1 AND id_usuario = $2 FOR UPDATE', [id, usuario]);
            if (!propia.rows.length) return null;
          }
          const { f, resultado, cat } = await calcularSolicitud(tx, req.body);
          const { criterio, periodos, litros_dia, actividad_mayor, nivel } = resultado;
          const valores = [f.personas, litros_dia, periodos.semana.total[criterio], periodos.mes.total[criterio],
            actividad_mayor, nivel, criterio, JSON.stringify(resultado)];
          const { rows } = edicion
            ? await tx.query(
              `UPDATE estimaciones SET num_personas=$1, litros_dia=$2, litros_semana=$3, litros_mes=$4,
               actividad_mayor=$5, nivel=$6, criterio=$7, resultado=$8
               WHERE id_estimacion=$9 RETURNING id_estimacion, fecha, resultado`, [...valores, id])
            : await tx.query(
              `INSERT INTO estimaciones (num_personas, litros_dia, litros_semana, litros_mes, actividad_mayor,
                 nivel, criterio, resultado, id_usuario, clave_guardado)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id_usuario, clave_guardado) DO NOTHING
               RETURNING id_estimacion, fecha, resultado`, [...valores, usuario, clave]);
          if (!rows.length) {
            const previa = await tx.query(
              'SELECT id_estimacion, fecha, resultado FROM estimaciones WHERE id_usuario=$1 AND clave_guardado=$2', [usuario, clave]);
            return { datos: previa.rows[0], repetida: true };
          }
          await guardarRespuestas(tx, rows[0].id_estimacion, f, cat);
          return { datos: rows[0] };
        });
        if (!guardada) return noEncontrada(res);
        res.status(edicion || guardada.repetida ? 200 : 201).json(guardada.datos);
      } catch (err) {
        return responderError(err, res, next);
      }
    };
  }

  router.post('/', guardar(false));
  router.put('/:id', guardar(true));

  router.get('/', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT id_estimacion, fecha, num_personas, litros_dia, actividad_mayor, nivel, criterio
           FROM estimaciones WHERE id_usuario = $1 ORDER BY fecha DESC, id_estimacion DESC`,
        [req.usuario.id_usuario]
      );
      res.json({ estimaciones: rows });
    } catch (err) {
      next(err);
    }
  });

  router.get('/respuestas', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT * FROM (${SELECT_DETALLE} WHERE e.id_usuario = $1
          ORDER BY e.fecha DESC, e.id_estimacion DESC LIMIT 200) recientes
          ORDER BY fecha ASC, id_estimacion ASC`, [req.usuario.id_usuario]);
      res.json({ estimaciones: rows });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const { rows: [detalle] } = await db.query(
        `${SELECT_DETALLE}           WHERE e.id_estimacion = $1 AND e.id_usuario = $2`,
        [req.params.id, req.usuario.id_usuario]
      );
      if (!detalle) return noEncontrada(res);
      res.json(detalle);
    } catch (err) {
      next(err);
    }
  });

  // Elimina una estimación del usuario. Sus respuestas y recomendaciones se borran en cascada.
  router.delete('/:id', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        'DELETE FROM estimaciones WHERE id_estimacion = $1 AND id_usuario = $2 RETURNING id_estimacion',
        [req.params.id, req.usuario.id_usuario]
      );
      if (!rows.length) return noEncontrada(res);
      res.json({ ok: true, id_estimacion: rows[0].id_estimacion });
    } catch (err) {
      next(err);
    }
  });
  return router;
};
