const router = require('express').Router();

const SYSTEM = `Eres EcoBot, el asistente de la plataforma eco_tecamac (Tecámac, Estado de México). 
Ayudas con medio ambiente en México: contaminación del agua, del suelo y subsuelo, manejo de residuos, reciclaje, composta, ahorro de agua y energía, huella de carbono, aire y biodiversidad.
Responde en español, claro y amable, en máximo 120 palabras, con pasos prácticos. Si no estás seguro de un dato, dilo. Si la pregunta no es de medio ambiente, redirige con amabilidad.`;

const KB = [
  { k: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'hey'], r: '¡Hola! 🌿 Soy EcoBot. Pregúntame sobre agua, residuos, reciclaje, composta, contaminación del suelo, huella de carbono o cómo cuidar el medio ambiente.' },
  { k: ['ahorrar agua', 'agua', 'regadera', 'ducha', 'fuga', 'consumo'], r: '💧 Para ahorrar agua: baños de 5 minutos, revisa fugas (una gota por segundo desperdicia muchos litros al día), cierra la llave al cepillarte, riega en la mañana o noche y reutiliza el agua de lavado para el WC. Usa la app "Consumo de agua" para medir tu gasto.' },
  { k: ['subsuelo', 'suelo', 'acuifero', 'derrame', 'lixiviado', 'fertilizante', 'pesticida'], r: '🌍 El suelo y el subsuelo se contaminan por derrames, tiraderos sin control (lixiviados), exceso de fertilizantes y fosas mal selladas. Eso puede llegar a los acuíferos. Evita tirar aceite, pintura o químicos al suelo o al drenaje, y reporta tiraderos clandestinos a la autoridad municipal o a PROFEPA.' },
  { k: ['residuos', 'basura', 'separar', 'separacion', 'tirar'], r: '🗑️ Separa en 4 grupos: orgánicos (verde), reciclables limpios y secos (azul), no reciclables (gris) y peligrosos (pilas, medicamentos, aceite, focos). Reduce primero, reutiliza después y recicla al final. Prueba el Clasificador de residuos de la plataforma.' },
  { k: ['composta', 'compostar', 'organico', 'organicos', 'cascara'], r: '🌱 Composta: mezcla restos de frutas y verduras (verde) con hojas secas o cartón (café), en proporción aproximada 1:2. Mantén húmedo como esponja exprimida, remueve cada semana y en 2 a 4 meses tendrás abono. No agregues carne, lácteos ni aceite.' },
  { k: ['plastico', 'pet', 'reciclar', 'reciclaje', 'botella', 'lata', 'vidrio', 'carton'], r: '♻️ Para reciclar: vacía y enjuaga envases, aplasta botellas y latas, mantén el cartón seco y lleva todo a un centro de acopio. Evita plásticos de un solo uso y el unicel, que casi no se recicla.' },
  { k: ['pila', 'pilas', 'bateria', 'electronico', 'celular', 'foco', 'medicina', 'medicamento', 'aceite'], r: '⚠️ Pilas, electrónicos, focos fluorescentes, medicamentos caducos y aceite de cocina usado son residuos peligrosos o de manejo especial: no van a la basura común ni al drenaje. Guárdalos en un frasco o caja y llévalos a un centro de acopio o punto autorizado.' },
  { k: ['huella', 'carbono', 'co2', 'cambio climatico', 'calentamiento'], r: '🌡️ Reduce tu huella de carbono: usa transporte público o bici, comparte auto, apaga lo que no uses, cambia a focos LED, come más vegetales y evita desperdiciar comida. Mide la tuya en la app "Huella de carbono".' },
  { k: ['aire', 'smog', 'ozono', 'contaminacion del aire', 'humo'], r: '🌫️ Para mejorar el aire: evita quemar basura u hojas, mantén tu vehículo afinado, usa menos el auto y consulta los índices de calidad del aire antes de hacer ejercicio al aire libre.' },
  { k: ['arbol', 'arboles', 'reforestar', 'reforestacion', 'plantar'], r: '🌳 Planta especies nativas de tu región, adecuadas al clima y al espacio, y riégalas bien los primeros años. Participa en jornadas de reforestación locales. Un árbol absorbe CO₂, da sombra y ayuda a recargar acuíferos.' },
  { k: ['tecamac', 'municipio', 'estado de mexico', 'edomex'], r: '📍 Tecámac, en el Estado de México, ha crecido rápido, lo que presiona el agua, el drenaje y el manejo de residuos. Puedes ayudar separando tu basura, cuidando el agua y participando en iniciativas vecinales.' },
  { k: ['denuncia', 'denunciar', 'profepa', 'reportar', 'tiradero'], r: '📣 Puedes presentar una denuncia ambiental ante PROFEPA (profepa.gob.mx) o la autoridad ambiental de tu estado o municipio. Incluye ubicación exacta, fotos, fecha y una descripción de lo que ocurre.' }
];

const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function local(msg) {
  const t = norm(msg);
  let mejor = null, max = 0;
  for (const e of KB) {
    const n = e.k.filter(k => t.includes(k)).length;
    if (n > max) { max = n; mejor = e; }
  }
  return mejor ? mejor.r : 'Puedo ayudarte con agua, residuos, reciclaje, composta, suelo y subsuelo, aire, árboles y huella de carbono. 🌎 Intenta preguntarme, por ejemplo: "¿cómo hago composta?" o "¿qué hago con las pilas usadas?".';
}

router.post('/', async (req, res) => {
  const mensaje = String(req.body.mensaje || '').trim().slice(0, 800);
  if (!mensaje) return res.status(400).json({ error: 'Escribe un mensaje.' });

  let historial = Array.isArray(req.body.historial) ? req.body.historial : [];
  historial = historial
    .filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .slice(-8)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
  while (historial.length && historial[0].role !== 'user') historial.shift();

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
          max_tokens: 500,
          system: SYSTEM,
          messages: [...historial, { role: 'user', content: mensaje }]
        })
      });
      if (r.ok) {
        const d = await r.json();
        const texto = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
        if (texto) return res.json({ respuesta: texto, origen: 'ia' });
      } else {
        console.error('Error API de IA:', r.status);
      }
    } catch (e) {
      console.error('Error al llamar a la IA:', e.message);
    }
  }
  res.json({ respuesta: local(mensaje), origen: 'local' });
});

module.exports = router;
