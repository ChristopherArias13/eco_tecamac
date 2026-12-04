const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db } = require('../config/db');

const isProd = process.env.NODE_ENV === 'production';
const DAY = 86400000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passValida = p => typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);

// Límite simple de intentos fallidos (5 cada 15 min por IP + correo)
const intentos = new Map();
const bloqueado = k => {
  const r = (intentos.get(k) || []).filter(t => Date.now() - t < 15 * 60000);
  intentos.set(k, r);
  return r.length >= 5;
};
const fallo = k => intentos.set(k, [...(intentos.get(k) || []), Date.now()]);

const cookieOpts = dias => ({ maxAge: dias * DAY, sameSite: 'lax', secure: isProd, path: '/' });

router.post('/registro', async (req, res, next) => {
  try {
    const nombre = String(req.body.nombre || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;
    if (nombre.length < 2 || nombre.length > 80) return res.status(400).json({ error: 'Escribe tu nombre (2 a 80 caracteres).' });
    if (!EMAIL.test(email) || email.length > 120) return res.status(400).json({ error: 'Correo no válido.' });
    if (!passValida(password)) return res.status(400).json({ error: 'La contraseña debe tener 8+ caracteres, con letras y números.' });
    const [ya] = await db().execute('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (ya.length) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
    const hash = await bcrypt.hash(password, 10);
    await db().execute('INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)', [nombre, email, hash]);
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!EMAIL.test(email) || !password) return res.status(400).json({ error: 'Escribe tu correo y contraseña.' });
    const key = `${req.ip}|${email}`;
    if (bloqueado(key)) return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });

    const [rows] = await db().execute('SELECT id, nombre, password_hash FROM usuarios WHERE email = ?', [email]);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(password, u.password_hash))) {
      fallo(key);
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }
    intentos.delete(key);

    // Cookies: "recordar" dura entre 30 y 100 días (se valida también aquí)
    const recordar = !!req.body.recordar;
    let dias = parseInt(req.body.dias, 10);
    if (!Number.isFinite(dias)) dias = 30;
    dias = Math.min(100, Math.max(30, dias));
    const anterior = req.cookies.eco_ultima_visita || null;

    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.userId = u.id;
      req.session.nombre = u.nombre;
      req.session.ultimaVisita = anterior;
      if (recordar) {
        req.session.cookie.maxAge = dias * DAY; // sesión persistente
        res.cookie('eco_recordar', email, cookieOpts(dias));
        res.cookie('eco_dias', String(dias), cookieOpts(dias));
      } else {
        res.clearCookie('eco_recordar');
        res.clearCookie('eco_dias');
      }
      res.cookie('eco_ultima_visita', new Date().toISOString(), cookieOpts(recordar ? dias : 30));
      res.json({ ok: true, nombre: u.nombre });
    });
  } catch (e) { next(e); }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('eco.sid');
    res.json({ ok: true });
  });
});

router.get('/me', (req, res) => {
  if (!req.session.userId) return res.json({ autenticado: false });
  res.json({ autenticado: true, nombre: req.session.nombre, ultimaVisita: req.session.ultimaVisita || null });
});

// Recuperar contraseña: genera un enlace de un solo uso válido 30 minutos.
// (En producción se enviaría por correo; aquí se imprime en la consola del servidor
//  y, fuera de producción, se devuelve para poder demostrarlo.)
router.post('/recuperar', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const respuesta = { ok: true, mensaje: 'Si el correo existe, se generó un enlace de recuperación.' };
    if (EMAIL.test(email)) {
      const [rows] = await db().execute('SELECT id FROM usuarios WHERE email = ?', [email]);
      if (rows.length) {
        const token = crypto.randomBytes(32).toString('hex');
        const hash = crypto.createHash('sha256').update(token).digest('hex');
        await db().execute('INSERT INTO tokens_recuperacion (usuario_id, token_hash, expira_en) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))', [rows[0].id, hash]);
        const enlace = `${req.protocol}://${req.get('host')}/?token=${token}`;
        console.log('Enlace de recuperación:', enlace);
        if (!isProd) respuesta.enlaceDemo = enlace;
      }
    }
    res.json(respuesta);
  } catch (e) { next(e); }
});

router.post('/restablecer', async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!passValida(password)) return res.status(400).json({ error: 'La contraseña debe tener 8+ caracteres, con letras y números.' });
    const hash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
    const [rows] = await db().execute('SELECT id, usuario_id FROM tokens_recuperacion WHERE token_hash = ? AND usado = 0 AND expira_en > NOW()', [hash]);
    if (!rows.length) return res.status(400).json({ error: 'El enlace no es válido o ya expiró.' });
    const nuevo = await bcrypt.hash(password, 10);
    await db().execute('UPDATE usuarios SET password_hash = ? WHERE id = ?', [nuevo, rows[0].usuario_id]);
    await db().execute('UPDATE tokens_recuperacion SET usado = 1 WHERE id = ?', [rows[0].id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
