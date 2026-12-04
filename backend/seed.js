// Crea el usuario de prueba para la entrega: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { initDb, db } = require('./config/db');

(async () => {
  await initDb();
  const email = 'prueba@ecotecamac.mx';
  const [ya] = await db().execute('SELECT id FROM usuarios WHERE email = ?', [email]);
  if (ya.length) console.log('El usuario de prueba ya existe.');
  else {
    await db().execute('INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)', ['Usuario de Prueba', email, await bcrypt.hash('Prueba2026', 10)]);
    console.log('Usuario de prueba creado -> prueba@ecotecamac.mx / Prueba2026');
  }
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
