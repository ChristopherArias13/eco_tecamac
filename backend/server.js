require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const { initDb } = require('./config/db');
const { requireAuth } = require('./middleware/auth');

const app = express();
const PUBLIC = path.join(__dirname, '..', 'frontend', 'public');
const PRIVATE = path.join(__dirname, '..', 'frontend', 'private');
const isProd = process.env.NODE_ENV === 'production';

if (isProd) app.set('trust proxy', 1); // necesario detrás de Render/Railway (HTTPS)
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());
app.use(session({
  name: 'eco.sid',
  secret: process.env.SESSION_SECRET || 'dev-secret-cambiar',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProd } // sin maxAge = cookie de sesión
}));

// ---- API ----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/apps', requireAuth, require('./routes/apps'));
app.use('/api/asistente', requireAuth, require('./routes/asistente'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ---- Zona privada (requiere sesión): página principal, 3 web apps, mapa y asistente ----
app.get('/app', requireAuth, (req, res) => res.sendFile(path.join(PRIVATE, 'app.html')));
app.use('/privado', requireAuth, express.static(path.join(PRIVATE, 'assets')));

// ---- Zona pública: login, registro, estilos ----
app.use(express.static(PUBLIC));
app.use((req, res) => res.redirect('/'));

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

const PORT = process.env.PORT || 3000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`eco_tecamac en http://localhost:${PORT}`)))
  .catch(e => { console.error('No se pudo conectar a MySQL:', e.message); process.exit(1); });
