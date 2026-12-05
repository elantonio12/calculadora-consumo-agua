const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const db = require('./db');
const crearApp = require('./app');

if (!process.env.SESSION_SECRET) {
  console.error('Falta SESSION_SECRET en .env / variables de entorno.');
  process.exit(1);
}

const app = crearApp({ db });
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
