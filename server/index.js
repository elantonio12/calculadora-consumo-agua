const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const db = require('./db');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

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

// Aquí irán las rutas: /api/auth, /api/estimaciones, etc.

// En producción, Express también sirve el frontend ya compilado.
const dist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(dist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(dist, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('Frontend no compilado. Ejecuta: npm run build');
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
