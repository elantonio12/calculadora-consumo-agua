const express = require('express');
const { requiereSesion } = require('./auth/sesion');

// Meta personal: litros por persona al día que el usuario quiere alcanzar (o null para quitarla).
module.exports = function crearRutasMeta({ db, sessionSecret }) {
  const router = express.Router();
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });
  router.use(requiereSesion({ db, secret: sessionSecret }));

  router.get('/', async (req, res, next) => {
    try {
      const { rows } = await db.query('SELECT meta_litros_pp FROM usuarios WHERE id_usuario = $1', [req.usuario.id_usuario]);
      const m = rows[0]?.meta_litros_pp;
      res.json({ meta: m == null ? null : Number(m) });
    } catch (err) {
      next(err);
    }
  });

  router.put('/', async (req, res, next) => {
    try {
      const m = req.body?.meta;
      if (m !== null && !(typeof m === 'number' && Number.isFinite(m) && m >= 10 && m <= 1000)) {
        return res.status(400).json({ error: 'La meta debe estar entre 10 y 1,000 litros por persona al día' });
      }
      const valor = m === null ? null : Math.round(m * 100) / 100;
      await db.query('UPDATE usuarios SET meta_litros_pp = $1 WHERE id_usuario = $2', [valor, req.usuario.id_usuario]);
      res.json({ meta: valor });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
