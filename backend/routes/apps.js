const router = require('express').Router();
const { db } = require('../config/db');

const rango = (v, min, max) => {
  const n = Number(v);
  return v !== '' && v !== null && Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const r1 = n => Math.round(n * 10) / 10;
const TABLAS = { huella: 'registros_huella', agua: 'registros_agua', residuos: 'registros_residuos' };

// Factores aproximados (con fines educativos)
const F = { autoKgKm: 0.192, redKgKwh: 0.438, kgPorComidaCarne: 2.5, semanasMes: 4.33 };
const A = { ducha: 9, descarga: 6, trastes: 20, lavadora: 60, riego: 15 }; // litros

router.get('/resumen', async (req, res, next) => {
  try {
    const id = req.session.userId;
    const [h] = await db().execute('SELECT total_kg FROM registros_huella WHERE usuario_id = ? ORDER BY id DESC LIMIT 1', [id]);
    const [a] = await db().execute('SELECT total_litros FROM registros_agua WHERE usuario_id = ? ORDER BY id DESC LIMIT 1', [id]);
    const [r] = await db().execute('SELECT contenedor, COUNT(*) AS n FROM registros_residuos WHERE usuario_id = ? GROUP BY contenedor', [id]);
    res.json({
      huella: h[0] ? Number(h[0].total_kg) : null,
      agua: a[0] ? Number(a[0].total_litros) : null,
      residuos: r.reduce((o, x) => ({ ...o, [x.contenedor]: Number(x.n) }), {})
    });
  } catch (e) { next(e); }
});

// ---- Web app 1: Huella de carbono ----
router.post('/huella', async (req, res, next) => {
  try {
    const km = rango(req.body.transporte_km, 0, 5000);
    const kwh = rango(req.body.electricidad_kwh, 0, 5000);
    const carne = rango(req.body.comidas_carne, 0, 21);
    if (km === null || kwh === null || carne === null || !Number.isInteger(carne))
      return res.status(400).json({ error: 'Revisa los datos: km (0-5000), kWh (0-5000) y comidas con carne (0-21).' });
    const desglose = {
      transporte: r1(km * F.semanasMes * F.autoKgKm),
      electricidad: r1(kwh * F.redKgKwh),
      carne: r1(carne * F.semanasMes * F.kgPorComidaCarne)
    };
    const total = r1(desglose.transporte + desglose.electricidad + desglose.carne);
    const [ins] = await db().execute(
      'INSERT INTO registros_huella (usuario_id, transporte_km, electricidad_kwh, comidas_carne, total_kg) VALUES (?, ?, ?, ?, ?)',
      [req.session.userId, km, kwh, carne, total]);
    res.status(201).json({ id: ins.insertId, total_kg: total, desglose });
  } catch (e) { next(e); }
});

// ---- Web app 2: Consumo de agua ----
router.post('/agua', async (req, res, next) => {
  try {
    const ducha = rango(req.body.ducha_min, 0, 120);
    const desc = rango(req.body.descargas, 0, 50);
    const tras = rango(req.body.trastes, 0, 10);
    const lav = rango(req.body.lavadora, 0, 14);
    const riego = rango(req.body.riego_min, 0, 240);
    if ([ducha, desc, tras, lav, riego].includes(null) || ![desc, tras, lav].every(Number.isInteger))
      return res.status(400).json({ error: 'Revisa los datos: hay valores fuera de rango.' });
    const desglose = {
      ducha: r1(ducha * A.ducha),
      sanitario: r1(desc * A.descarga),
      trastes: r1(tras * A.trastes),
      lavadora: r1((lav * A.lavadora) / 7),
      riego: r1(riego * A.riego)
    };
    const total = r1(Object.values(desglose).reduce((s, v) => s + v, 0));
    const [ins] = await db().execute(
      'INSERT INTO registros_agua (usuario_id, ducha_min, descargas, trastes, lavadora, riego_min, total_litros) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.session.userId, ducha, desc, tras, lav, riego, total]);
    res.status(201).json({ id: ins.insertId, total_litros: total, desglose });
  } catch (e) { next(e); }
});

// ---- Web app 3: Clasificador de residuos ----
router.post('/residuos', async (req, res, next) => {
  try {
    const objeto = String(req.body.objeto || '').trim().slice(0, 60);
    const { contenedor } = req.body;
    if (!objeto || !['organico', 'reciclable', 'no_reciclable', 'peligroso'].includes(contenedor))
      return res.status(400).json({ error: 'Datos de residuo no válidos.' });
    const [ins] = await db().execute('INSERT INTO registros_residuos (usuario_id, objeto, contenedor) VALUES (?, ?, ?)', [req.session.userId, objeto, contenedor]);
    res.status(201).json({ id: ins.insertId });
  } catch (e) { next(e); }
});

// ---- Listar y eliminar (comunes a las 3 apps; solo los datos del propio usuario) ----
router.get('/:app', async (req, res, next) => {
  const t = TABLAS[req.params.app];
  if (!t) return res.status(404).json({ error: 'App no encontrada' });
  try {
    const [rows] = await db().execute(`SELECT * FROM ${t} WHERE usuario_id = ? ORDER BY id DESC LIMIT 100`, [req.session.userId]);
    res.json(rows);
  } catch (e) { next(e); }
});

router.delete('/:app/:id', async (req, res, next) => {
  const t = TABLAS[req.params.app];
  if (!t) return res.status(404).json({ error: 'App no encontrada' });
  try {
    const [r] = await db().execute(`DELETE FROM ${t} WHERE id = ? AND usuario_id = ?`, [Number(req.params.id) || 0, req.session.userId]);
    res.json({ ok: r.affectedRows > 0 });
  } catch (e) { next(e); }
});

module.exports = router;
