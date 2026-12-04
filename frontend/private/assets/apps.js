// Las 3 web apps: Huella de carbono, Consumo de agua y Clasificador de residuos
(() => {
  const { $, api, toast, esc, fecha } = EcoUI;
  const num = id => $(id).value.trim() === '' ? NaN : Number($(id).value);

  // ---------- utilidades ----------
  function barras(desglose, etiquetas, unidad) {
    const max = Math.max(...Object.values(desglose), 1);
    return '<div class="barras">' + Object.entries(desglose).map(([k, v]) =>
      `<div class="fila-barra"><div style="display:flex;justify-content:space-between"><span>${etiquetas[k]}</span><b>${v} ${unidad}</b></div><div class="pista"><i data-w="${Math.round(v / max * 100)}"></i></div></div>`
    ).join('') + '</div>';
  }
  function animar(cont) { requestAnimationFrame(() => cont.querySelectorAll('i[data-w]').forEach(i => (i.style.width = i.dataset.w + '%'))); }
  async function borrar(app, id, recargar) {
    if (!confirm('¿Eliminar este registro?')) return;
    try { await api(`/api/apps/${app}/${id}`, { method: 'DELETE' }); toast('Registro eliminado'); await recargar(); cargarResumen(); }
    catch (e) { toast(e.message); }
  }
  function pintarLista(sel, filas, vacio, render, app, recargar) {
    const cont = $(sel);
    cont.innerHTML = '';
    if (!filas.length) { cont.innerHTML = `<div class="vacio">${vacio}</div>`; return; }
    filas.forEach(f => {
      const d = document.createElement('div');
      d.className = 'reg';
      d.innerHTML = `<div>${render(f)}<small>${fecha(f.creado_en)}</small></div><button class="btn peligro peq" aria-label="Eliminar">🗑️</button>`;
      d.querySelector('button').addEventListener('click', () => borrar(app, f.id, recargar));
      cont.appendChild(d);
    });
  }

  // ---------- 1) HUELLA DE CARBONO ----------
  async function cargarHuella() {
    const filas = await api('/api/apps/huella');
    pintarLista('#h-lista', filas, 'Aún no tienes cálculos guardados.',
      f => `<b>${Number(f.total_kg)} kg CO₂e/mes</b><small>${Number(f.transporte_km)} km/sem · ${Number(f.electricidad_kwh)} kWh · ${f.comidas_carne} comidas con carne/sem</small>`,
      'huella', cargarHuella);
  }
  $('#f-huella').addEventListener('submit', async e => {
    e.preventDefault();
    const body = { transporte_km: num('#h-km'), electricidad_kwh: num('#h-kwh'), comidas_carne: num('#h-carne') };
    if (Object.values(body).some(v => Number.isNaN(v) || v < 0)) return toast('Completa los tres campos con números válidos.');
    const btn = e.submitter; btn.disabled = true;
    try {
      const r = await api('/api/apps/huella', { method: 'POST', body: JSON.stringify(body) });
      const arboles = Math.ceil(r.total_kg * 12 / 21); // ~21 kg CO₂ absorbidos por árbol adulto al año (aprox.)
      const mayor = Object.entries(r.desglose).sort((a, b) => b[1] - a[1])[0][0];
      const tips = { transporte: 'Tu mayor fuente es el transporte: prueba compartir auto, usar transporte público o bicicleta.', electricidad: 'Tu mayor fuente es la electricidad: usa focos LED y desconecta aparatos que no uses.', carne: 'Tu mayor fuente es la alimentación: sustituir algunas comidas con carne por vegetales reduce mucho tu huella.' };
      const cont = $('#r-huella');
      cont.innerHTML = `<div class="resultado"><div class="muted">Tu huella estimada</div><div class="gran">${r.total_kg} kg CO₂e/mes</div>
        ${barras(r.desglose, { transporte: '🚗 Transporte', electricidad: '💡 Electricidad', carne: '🥩 Alimentación (carne)' }, 'kg')}
        <p style="margin-top:.8rem">🌳 Necesitarías unos <b>${arboles} árboles</b> adultos al año para compensarla (cálculo aproximado).</p>
        <p class="muted" style="margin-top:.4rem">${tips[mayor]}</p></div>`;
      animar(cont);
      toast('Cálculo guardado ✔');
      await cargarHuella(); cargarResumen();
    } catch (err) { toast(err.message); }
    btn.disabled = false;
  });

  // ---------- 2) CONSUMO DE AGUA ----------
  async function cargarAgua() {
    const filas = await api('/api/apps/agua');
    pintarLista('#a-lista', filas, 'Aún no tienes cálculos guardados.',
      f => `<b>${Number(f.total_litros)} litros/día</b><small>${Number(f.ducha_min)} min regadera · ${f.descargas} descargas · ${f.lavadora} lavadas/sem</small>`,
      'agua', cargarAgua);
  }
  $('#f-agua').addEventListener('submit', async e => {
    e.preventDefault();
    const body = { ducha_min: num('#a-ducha'), descargas: num('#a-desc'), trastes: num('#a-tras'), lavadora: num('#a-lav'), riego_min: num('#a-riego') };
    if (Object.values(body).some(v => Number.isNaN(v) || v < 0)) return toast('Completa todos los campos con números válidos.');
    const btn = e.submitter; btn.disabled = true;
    try {
      const r = await api('/api/apps/agua', { method: 'POST', body: JSON.stringify(body) });
      const nivel = r.total_litros <= 100 ? ['🟢', 'Excelente: estás dentro del rango de referencia de la ONU/OMS.'] : r.total_litros <= 200 ? ['🟡', 'Moderado: puedes ahorrar con pequeños cambios.'] : ['🔴', 'Alto: revisa dónde puedes reducir (regadera, riego, fugas).'];
      const mayor = Object.entries(r.desglose).sort((a, b) => b[1] - a[1])[0][0];
      const tips = { ducha: 'Baños más cortos (5 min) y regaderas ahorradoras reducen mucho el gasto.', sanitario: 'Revisa que el WC no tenga fugas; una descarga de doble botón ahorra agua.', trastes: 'Enjabona con la llave cerrada y enjuaga después.', lavadora: 'Lava solo con carga completa.', riego: 'Riega por la mañana o noche, con regadera o riego por goteo.' };
      const cont = $('#r-agua');
      cont.innerHTML = `<div class="resultado"><div class="muted">Tu consumo estimado</div><div class="gran">${r.total_litros} litros/día</div>
        <p>${nivel[0]} ${nivel[1]}</p>
        ${barras(r.desglose, { ducha: '🚿 Regadera', sanitario: '🚽 WC', trastes: '🍽️ Trastes', lavadora: '🧺 Lavadora', riego: '🌿 Riego' }, 'L')}
        <p class="muted" style="margin-top:.8rem">${tips[mayor]}</p></div>`;
      animar(cont);
      toast('Cálculo guardado ✔');
      await cargarAgua(); cargarResumen();
    } catch (err) { toast(err.message); }
    btn.disabled = false;
  });

  // ---------- 3) CLASIFICADOR DE RESIDUOS ----------
  const CONT = {
    organico: ['🟢 Orgánico', 'Contenedor verde o composta'],
    reciclable: ['🔵 Reciclable', 'Contenedor azul o centro de acopio'],
    no_reciclable: ['⚪ No reciclable', 'Contenedor gris (basura general)'],
    peligroso: ['🔴 Peligroso / especial', 'Punto de acopio autorizado; no va a la basura ni al drenaje']
  };
  const ITEMS = [
    ['🍌', 'Cáscaras de fruta y verdura', 'organico', 'Ideales para composta.'],
    ['🍲', 'Restos de comida', 'organico', 'Sin aceite excesivo; evita carne y lácteos en la composta casera.'],
    ['☕', 'Café molido y bolsitas de té', 'organico', 'Excelentes para composta; retira grapas de las bolsitas.'],
    ['🍂', 'Hojas y poda', 'organico', 'Aportan material "café" a la composta.'],
    ['🥚', 'Cascarón de huevo', 'organico', 'Tritúralo: aporta calcio a la composta.'],
    ['🧴', 'Botella de PET', 'reciclable', 'Vacía, enjuaga y aplasta. Quita la tapa si tu centro lo pide.'],
    ['🥫', 'Lata de aluminio o acero', 'reciclable', 'Enjuaga y aplasta. El metal se recicla casi infinitamente.'],
    ['🫙', 'Frasco o botella de vidrio', 'reciclable', 'Enjuaga. No mezcles vidrio roto con el resto: envuélvelo.'],
    ['📦', 'Cartón limpio y seco', 'reciclable', 'Aplana las cajas. Si está engrasado, no sirve.'],
    ['📰', 'Papel y periódico', 'reciclable', 'Debe estar seco y limpio.'],
    ['🛍️', 'Bolsa de plástico limpia', 'reciclable', 'Solo en centros que la reciban; mejor evita usarla.'],
    ['🧃', 'Envase tipo Tetra Pak', 'reciclable', 'Enjuaga, aplasta y llévalo a un acopio que lo acepte.'],
    ['🍔', 'Unicel (poliestireno)', 'no_reciclable', 'Casi no se recicla: evítalo y elige envases reutilizables.'],
    ['🧻', 'Papel higiénico y pañuelos usados', 'no_reciclable', 'Van a la basura general.'],
    ['👶', 'Pañales y toallas sanitarias', 'no_reciclable', 'Envuélvelos y deséchalos en la basura general.'],
    ['🚬', 'Colillas de cigarro', 'no_reciclable', 'Contienen plástico y químicos; nunca al suelo ni al drenaje.'],
    ['🍕', 'Papel o cartón con grasa', 'no_reciclable', 'La grasa impide su reciclaje.'],
    ['🔋', 'Pilas y baterías', 'peligroso', 'Contienen metales pesados: llévalas a un centro de acopio.'],
    ['💡', 'Focos fluorescentes (ahorradores)', 'peligroso', 'Contienen mercurio. No los rompas; llévalos a acopio.'],
    ['💊', 'Medicamentos caducos', 'peligroso', 'Nunca al drenaje; busca contenedores de acopio en farmacias o centros de salud.'],
    ['🛢️', 'Aceite de cocina usado', 'peligroso', 'Guárdalo en una botella cerrada y llévalo a acopio. Un litro puede contaminar mucha agua.'],
    ['📱', 'Celulares y electrónicos', 'peligroso', 'Residuos electrónicos: lleva a acopio o programas de reciclaje.'],
    ['🎨', 'Pintura, solventes y aerosoles', 'peligroso', 'Residuos químicos: entrégalos a un punto de acopio autorizado.'],
    ['🌡️', 'Termómetro de mercurio', 'peligroso', 'Contiene mercurio: no lo tires; consulta un punto de acopio.']
  ];
  let fCont = 'todos', sel = null;

  const fr = $('#f-res');
  [['todos', '🌎 Todos'], ...Object.entries(CONT).map(([k, v]) => [k, v[0]])].forEach(([k, n]) => {
    const b = document.createElement('button');
    b.className = 'chip' + (k === 'todos' ? ' activo' : '');
    b.textContent = n;
    b.addEventListener('click', () => { fCont = k; fr.querySelectorAll('.chip').forEach(c => c.classList.toggle('activo', c === b)); pintarItems(); });
    fr.appendChild(b);
  });
  $('#q-res').addEventListener('input', pintarItems);

  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function pintarItems() {
    const q = norm($('#q-res').value.trim());
    const cont = $('#items');
    cont.innerHTML = '';
    const lista = ITEMS.filter(i => (fCont === 'todos' || i[2] === fCont) && norm(i[1]).includes(q));
    if (!lista.length) cont.innerHTML = '<div class="vacio" style="grid-column:1/-1">No encontré ese objeto. Prueba con otra palabra.</div>';
    lista.forEach(i => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'item' + (sel === i ? ' sel' : '');
      b.innerHTML = `<div class="e">${i[0]}</div><div style="font-weight:600;font-size:.9rem;margin:.2rem 0">${esc(i[1])}</div><span class="cont c-${i[2]}">${CONT[i[2]][0]}</span>`;
      b.addEventListener('click', () => { sel = i; mostrarDetalle(); pintarItems(); });
      cont.appendChild(b);
    });
  }
  function mostrarDetalle() {
    const d = $('#detalle');
    d.hidden = false;
    d.innerHTML = `<h3>${sel[0]} ${esc(sel[1])}</h3><p style="margin:.4rem 0"><span class="cont c-${sel[2]}">${CONT[sel[2]][0]}</span> <b>${CONT[sel[2]][1]}</b></p><p class="muted">${esc(sel[3])}</p><button class="btn" id="btn-sep" style="margin-top:.8rem">✔ Registrar que lo separé</button>`;
    $('#btn-sep').addEventListener('click', async () => {
      try { await api('/api/apps/residuos', { method: 'POST', body: JSON.stringify({ objeto: sel[1], contenedor: sel[2] }) }); toast('¡Gracias por separar bien! 🌱'); await cargarResiduos(); cargarResumen(); }
      catch (e) { toast(e.message); }
    });
  }
  async function cargarResiduos() {
    const filas = await api('/api/apps/residuos');
    const cuentas = {};
    filas.forEach(f => (cuentas[f.contenedor] = (cuentas[f.contenedor] || 0) + 1));
    $('#cuentas').innerHTML = Object.entries(CONT).map(([k, v]) => `<span class="cont c-${k}">${v[0]}: ${cuentas[k] || 0}</span>`).join('');
    pintarLista('#r-lista', filas, 'Aún no registras residuos. Elige uno a la izquierda.',
      f => `<b>${esc(f.objeto)}</b> <span class="cont c-${f.contenedor}">${CONT[f.contenedor][0]}</span>`,
      'residuos', cargarResiduos);
  }

  pintarItems();
  Promise.all([cargarHuella(), cargarAgua(), cargarResiduos()]).catch(() => {});
})();
