const path = require('path');
const express = require('express');
const crearRutasAuth = require('./auth/rutas');
const crearRutasCatalogos = require('./catalogos');
const { calcularSolicitud, responderError } = require('./calcular');
const crearRutasEstimaciones = require('./estimaciones');
const crearRutasMeta = require('./meta');

// Construye la app de Express. Recibe `db` para poder probarla con otra base (ver test/).
function crearApp({ db, isProd = process.env.NODE_ENV === 'production', sessionSecret = process.env.SESSION_SECRET } = {}) {
  const app = express();
  app.set('trust proxy', 1); // Render va detrás de un proxy: necesario para IP real y cookies Secure
  app.use(express.json());

  // Responde sin tocar la base de datos. Render lo usa como health check.
  app.get('/api/ping', (_req, res) => {
    res.json({ ok: true });
  });

  // Prueba la conexión con PostgreSQL (Neon).
  app.get('/api/health', async (_req, res) => {
    try {
      const { rows } = await db.query('SELECT now() AS ahora');
      res.json({ ok: true, db: 'conectada', ahora: rows[0].ahora });
    } catch (err) {
      console.error('Fallo en /api/health:', err.message);
      res.status(503).json({
        ok: false,
        db: 'sin conexión',
        ...(isProd ? {} : { detalle: err.message }),
      });
    }
  });

  // Cuenta: /api/auth/registro, /login, /logout, /me
  app.use('/api/auth', crearRutasAuth({ db, isProd, sessionSecret }));

  // Catálogos (públicos) y estimaciones (requieren sesión)
  app.use('/api/catalogos', crearRutasCatalogos({ db }));
  app.post('/api/calcular', async (req, res, next) => {
    try {
      const { resultado } = await calcularSolicitud(db, req.body);
      res.json(resultado);
    } catch (err) {
      return responderError(err, res, next);
    }
  });
  app.use('/api/estimaciones', crearRutasEstimaciones({ db, sessionSecret }));
  app.use('/api/meta', crearRutasMeta({ db, sessionSecret }));

  // Cualquier /api desconocida responde JSON (no el HTML del frontend).
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  // En producción, Express también sirve el frontend ya compilado.
  const dist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(dist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(dist, 'index.html'), (err) => {
      if (err) res.status(404).send('Frontend no compilado. Ejecuta: npm run build');
    });
  });

  // JSON mal formado u otros errores: nunca filtrar detalles al cliente.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
    console.error('Error no controlado:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = crearApp;
