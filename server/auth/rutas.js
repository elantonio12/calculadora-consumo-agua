const express = require('express');
const bcrypt = require('bcryptjs');
const { COOKIE, hashToken, leerCookie, opcionesCookie, crearSesion, requiereSesion } = require('./sesion');

const COSTO_BCRYPT = 10;
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Hash de relleno para que "correo inexistente" tarde lo mismo que "contraseña incorrecta".
const HASH_RELLENO = bcrypt.hashSync('relleno-no-valido', COSTO_BCRYPT);

// Límite sencillo en memoria: 5 intentos fallidos por IP+correo cada 15 min.
function crearLimitador({ max = 5, ventanaMs = 15 * 60 * 1000 } = {}) {
  const fallos = new Map();
  const vigente = (k) => {
    const f = (fallos.get(k) || []).filter((t) => Date.now() - t < ventanaMs);
    fallos.set(k, f);
    return f;
  };
  return {
    bloqueado: (k) => vigente(k).length >= max,
    fallo: (k) => vigente(k).push(Date.now()),
    limpiar: (k) => fallos.delete(k),
  };
}

function validar({ nombre, correo, contrasena }, { exigirNombre }) {
  if (exigirNombre) {
    if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 100) {
      return 'El nombre es obligatorio (máximo 100 caracteres)';
    }
  }
  if (typeof correo !== 'string' || correo.length > 254 || !CORREO_RE.test(correo.trim())) {
    return 'Escribe un correo válido';
  }
  if (typeof contrasena !== 'string') return 'La contraseña es obligatoria';
  if (exigirNombre) {
    if (contrasena.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
    if (Buffer.byteLength(contrasena, 'utf8') > 72) return 'La contraseña es demasiado larga (máximo 72 bytes)';
  }
  return null;
}

module.exports = function crearRutasAuth({ db, isProd, sessionSecret }) {
  const router = express.Router();
  const limitador = crearLimitador();
  const secret = sessionSecret;
  const exigeSesion = requiereSesion({ db, secret });

  router.post('/registro', async (req, res, next) => {
    try {
      const body = req.body || {};
      const error = validar(body, { exigirNombre: true });
      if (error) return res.status(400).json({ error });

      const correo = body.correo.trim().toLowerCase();
      const hash = await bcrypt.hash(body.contrasena, COSTO_BCRYPT);
      let usuario;
      try {
        const r = await db.query(
          `INSERT INTO usuarios (nombre, correo, contrasena_hash) VALUES ($1, $2, $3)
           RETURNING id_usuario, nombre, correo`,
          [body.nombre.trim(), correo, hash]
        );
        usuario = r.rows[0];
      } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: 'Ese correo ya está registrado' });
        throw err;
      }
      await crearSesion({ db, res, idUsuario: usuario.id_usuario, isProd, secret });
      res.status(201).json({ usuario });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const body = req.body || {};
      const error = validar(body, { exigirNombre: false });
      if (error) return res.status(400).json({ error });

      const correo = body.correo.trim().toLowerCase();
      const clave = `${req.ip}|${correo}`;
      if (limitador.bloqueado(clave)) {
        return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo' });
      }

      const { rows } = await db.query(
        'SELECT id_usuario, nombre, correo, contrasena_hash FROM usuarios WHERE lower(correo) = $1',
        [correo]
      );
      const u = rows[0];
      const ok = await bcrypt.compare(body.contrasena, u ? u.contrasena_hash : HASH_RELLENO);
      if (!u || !ok) {
        limitador.fallo(clave);
        return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
      }

      limitador.limpiar(clave);
      await db.query('DELETE FROM sesiones WHERE expira_en < now()'); // limpieza de sesiones vencidas
      await crearSesion({ db, res, idUsuario: u.id_usuario, isProd, secret });
      res.json({ usuario: { id_usuario: u.id_usuario, nombre: u.nombre, correo: u.correo } });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', async (req, res, next) => {
    try {
      const token = leerCookie(req, COOKIE);
      if (token) await db.query('DELETE FROM sesiones WHERE token_hash = $1', [hashToken(token, secret)]);
      const { maxAge, ...sinMaxAge } = opcionesCookie(isProd);
      res.clearCookie(COOKIE, sinMaxAge);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', exigeSesion, (req, res) => {
    res.json({ usuario: req.usuario });
  });

  return router;
};

module.exports.requiereSesion = requiereSesion;
