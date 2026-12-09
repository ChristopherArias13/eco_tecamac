const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const base = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || ''
};
if (process.env.DB_SSL === 'true') base.ssl = { rejectUnauthorized: false };
const DB_NAME = process.env.DB_NAME || 'eco_tecamac';
let pool;

async function initDb() {
  // Crea la base si el usuario tiene permiso (en hostings gratuitos ya viene creada)
  try {
    const boot = await mysql.createConnection(base);
    await boot.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await boot.end();
  } catch (e) {
    console.warn('Aviso: no se pudo crear la base (¿ya existe?):', e.message);
  }
  pool = mysql.createPool({ ...base, database: DB_NAME, waitForConnections: true, connectionLimit: 10 });
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');
  for (const stmt of sql.split(';').map(s => s.trim()).filter(Boolean)) await pool.query(stmt);
  console.log(`MySQL conectado: base "${DB_NAME}" lista.`);
}

const db = () => pool;
module.exports = { initDb, db };

