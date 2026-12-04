// Núcleo del panel: sesión, navegación, tema, resumen y utilidades compartidas
(() => {
  const $ = s => document.querySelector(s);
  const api = async (url, opt = {}) => {
    const r = await fetch(url, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opt });
    if (r.status === 401) { location.href = '/'; throw new Error('Sesión expirada'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Error inesperado');
    return d;
  };
  const toast = t => {
    const el = $('#toast');
    el.textContent = t; el.classList.add('ver');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('ver'), 2800);
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fecha = f => new Date(f).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  window.EcoUI = { $, api, toast, esc, fecha };

  // Pantalla de carga
  window.addEventListener('load', () => setTimeout(() => $('#loader').classList.add('oculto'), 1300));

  // Navegación por secciones (#inicio, #mapa, …)
  const secciones = [...document.querySelectorAll('.seccion')].map(s => s.id);
  function ir() {
    const id = secciones.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'inicio';
    document.querySelectorAll('.seccion').forEach(s => s.classList.toggle('activa', s.id === id));
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + id));
    window.scrollTo({ top: 0 });
    document.dispatchEvent(new CustomEvent('seccion', { detail: id }));
  }
  window.addEventListener('hashchange', ir);

  // Sesión
  api('/api/auth/me').then(d => {
    if (!d.autenticado) return (location.href = '/');
    $('#usuario').textContent = '👤 ' + d.nombre;
    if (d.ultimaVisita) $('#ultima').textContent = `Hola, ${d.nombre}. Tu última visita fue el ${fecha(d.ultimaVisita)}.`;
    else $('#ultima').textContent = `¡Bienvenido por primera vez, ${d.nombre}!`;
  });
  $('#btn-salir').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    location.href = '/';
  });
  $('#btn-tema').addEventListener('click', () => Eco.alternarTema());

  // Resumen del inicio
  window.cargarResumen = async () => {
    try {
      const r = await api('/api/apps/resumen');
      $('#s-huella').textContent = r.huella ?? '—';
      $('#s-agua').textContent = r.agua ?? '—';
      $('#s-res').textContent = Object.values(r.residuos).reduce((a, b) => a + b, 0);
    } catch (_) { /* sin datos aún */ }
  };

  const CONSEJOS = [
    'Cierra la llave mientras te cepillas los dientes: ahorras varios litros cada vez.',
    'Separa tus residuos orgánicos: con ellos puedes hacer composta para tus plantas.',
    'Lleva tus pilas usadas a un centro de acopio; nunca a la basura común.',
    'Usa bolsas reutilizables y evita los plásticos de un solo uso.',
    'Apaga luces y desconecta cargadores que no uses: ahorras energía y dinero.',
    'Riega tus plantas temprano o al atardecer para que el agua no se evapore.',
    'Camina, usa bici o transporte público para reducir tu huella de carbono.'
  ];
  $('#consejo').textContent = CONSEJOS[Math.floor(Math.random() * CONSEJOS.length)];

  ir();
  cargarResumen();
})();
