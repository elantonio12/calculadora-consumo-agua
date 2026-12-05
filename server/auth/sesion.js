const crypto = require('crypto');

const COOKIE = 'sid';
const DURACION_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

// Lee la cookie sin depender de cookie-parser.
function leerCookie(req, nombre) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const par of header.split(';')) {
    const i = par.indexOf('=');
    if (i === -1) continue;
    if (par.slice(0, i).trim() === nombre) {
      try { return decodeURIComponent(par.slice(i + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

// En la base solo se guarda un HMAC del token (con SESSION_SECRET), nunca el token.
function hashToken(token, secret) {
  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}

function opcionesCookie(isProd) {
  return { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/', maxAge: DURACION_MS };
}

async function crearSesion({ db, res, idUsuario, isProd, secret }) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.query(
    `INSERT INTO sesiones (token_hash, id_usuario, expira_en) VALUES ($1, $2, now() + ($3 || ' milliseconds')::interval)`,
    [hashToken(token, secret), idUsuario, String(DURACION_MS)]
  );
  res.cookie(COOKIE, token, opcionesCookie(isProd));
}

// Middleware: exige sesión válida y pone req.usuario = { id_usuario, nombre, correo }.
function requiereSesion({ db, secret }) {
  return async (req, res, next) => {
    try {
      const token = leerCookie(req, COOKIE);
      if (!token) return res.status(401).json({ error: 'No has iniciado sesión' });
      const { rows } = await db.query(
        `SELECT u.id_usuario, u.nombre, u.correo
           FROM sesiones s JOIN usuarios u USING (id_usuario)
          WHERE s.token_hash = $1 AND s.expira_en > now()`,
        [hashToken(token, secret)]
      );
      if (!rows.length) return res.status(401).json({ error: 'Sesión expirada o inválida' });
      req.usuario = rows[0];
      req.tokenHash = hashToken(token, secret);
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { COOKIE, leerCookie, hashToken, opcionesCookie, crearSesion, requiereSesion };
