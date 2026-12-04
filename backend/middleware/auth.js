// Protege rutas privadas: páginas (redirige al login) y API (responde 401)
exports.requireAuth = (req, res, next) => {
  if (req.session && req.session.userId) return next();
  if (req.originalUrl.startsWith('/api')) return res.status(401).json({ error: 'Sesión no iniciada' });
  return res.redirect('/');
};
