// EcoBot: chat con el asistente de IA (el backend usa la IA si hay clave; si no, base local)
(() => {
  const { $, api, esc } = EcoUI;
  const msgs = $('#msgs');
  const historial = [];

  const SUGS = ['¿Cómo ahorro agua en casa?', '¿Cómo hago composta?', '¿Qué hago con las pilas usadas?', '¿Cómo se contamina el subsuelo?', '¿Cómo reduzco mi huella de carbono?'];
  $('#sugs').innerHTML = '';
  SUGS.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = s;
    b.addEventListener('click', () => enviar(s));
    $('#sugs').appendChild(b);
  });

  const formato = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  function burbuja(texto, tipo) {
    const d = document.createElement('div');
    d.className = 'burbuja ' + tipo;
    d.innerHTML = formato(texto);
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  burbuja('¡Hola! Soy **EcoBot** 🌿 Pregúntame sobre agua, suelo y subsuelo, residuos, reciclaje, composta, aire o huella de carbono.', 'bot');

  let ocupado = false;
  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    burbuja(texto, 'yo');
    const pensando = burbuja('EcoBot está escribiendo…', 'bot escribe');
    try {
      const d = await api('/api/asistente', { method: 'POST', body: JSON.stringify({ mensaje: texto, historial }) });
      pensando.remove();
      burbuja(d.respuesta, 'bot');
      historial.push({ role: 'user', content: texto }, { role: 'assistant', content: d.respuesta });
    } catch (e) {
      pensando.remove();
      burbuja('Uy, no pude responder ahora. Intenta de nuevo en un momento.', 'bot');
    }
    ocupado = false;
  }
  $('#f-chat').addEventListener('submit', e => {
    e.preventDefault();
    const i = $('#chat-in');
    const t = i.value; i.value = '';
    enviar(t);
  });
})();
