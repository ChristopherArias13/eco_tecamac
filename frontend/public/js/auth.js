(() => {
  const $ = s => document.querySelector(s);
  const msg = $('#msg');
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PASS = p => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
  const forms = { login: $('#form-login'), registro: $('#form-registro'), recuperar: $('#form-recuperar'), restablecer: $('#form-restablecer') };

  const aviso = (html, tipo = 'error', esHtml = false) => {
    msg.className = 'msg ' + tipo;
    if (esHtml) msg.innerHTML = html; else msg.textContent = html;
  };
  const limpiar = () => { msg.className = 'msg'; msg.textContent = ''; };
  const mostrar = nombre => {
    Object.entries(forms).forEach(([k, f]) => (f.hidden = k !== nombre));
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('activo', b.dataset.tab === nombre));
    $('#tabs').hidden = nombre === 'recuperar' || nombre === 'restablecer';
    limpiar();
  };

  async function api(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Error inesperado, intenta de nuevo.');
    return d;
  }
  const ocupado = (form, v) => form.querySelectorAll('button[type=submit]').forEach(b => (b.disabled = v));

  // Pantalla de carga inicial
  window.addEventListener('load', () => setTimeout(() => $('#loader').classList.add('oculto'), 1600));

  // Si ya hay sesión activa, ir directo a la app
  fetch('/api/auth/me', { credentials: 'same-origin' }).then(r => r.json()).then(d => { if (d.autenticado) location.href = '/app'; }).catch(() => {});

  // Pestañas y enlaces
  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.tab)));
  document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.ir)));

  // Cookie "recordar usuario": rellena el formulario
  const recordado = Eco.getCookie('eco_recordar');
  if (recordado) {
    $('#l-email').value = recordado;
    $('#l-recordar').checked = true;
    const d = parseInt(Eco.getCookie('eco_dias'), 10);
    if (d >= 30 && d <= 100) $('#l-dias').value = d;
  }
  const syncDias = () => {
    $('#dias-box').hidden = !$('#l-recordar').checked;
    $('#dias-val').textContent = $('#l-dias').value;
  };
  $('#l-recordar').addEventListener('change', syncDias);
  $('#l-dias').addEventListener('input', syncDias);
  syncDias();

  // Login
  forms.login.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#l-email').value.trim(), password = $('#l-pass').value;
    if (!EMAIL.test(email)) return aviso('Escribe un correo válido.');
    if (!password) return aviso('Escribe tu contraseña.');
    ocupado(forms.login, true);
    try {
      const d = await api('/api/auth/login', { email, password, recordar: $('#l-recordar').checked, dias: Number($('#l-dias').value) });
      aviso(`¡Bienvenido, ${d.nombre}!`, 'ok');
      $('#loader-txt').textContent = 'Entrando a tu panel…';
      $('#loader').classList.remove('oculto');
      setTimeout(() => (location.href = '/app'), 1200);
    } catch (err) { aviso(err.message); ocupado(forms.login, false); }
  });

  // Registro
  forms.registro.addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('#r-nombre').value.trim(), email = $('#r-email').value.trim(), p = $('#r-pass').value;
    if (nombre.length < 2) return aviso('Escribe tu nombre.');
    if (!EMAIL.test(email)) return aviso('Escribe un correo válido.');
    if (!PASS(p)) return aviso('La contraseña debe tener 8+ caracteres, con letras y números.');
    if (p !== $('#r-pass2').value) return aviso('Las contraseñas no coinciden.');
    ocupado(forms.registro, true);
    try {
      await api('/api/auth/registro', { nombre, email, password: p });
      forms.registro.reset();
      $('#l-email').value = email;
      mostrar('login');
      aviso('¡Cuenta creada! Ya puedes iniciar sesión.', 'ok');
    } catch (err) { aviso(err.message); }
    ocupado(forms.registro, false);
  });

  // Recuperar
  forms.recuperar.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#c-email').value.trim();
    if (!EMAIL.test(email)) return aviso('Escribe un correo válido.');
    ocupado(forms.recuperar, true);
    try {
      const d = await api('/api/auth/recuperar', { email });
      if (d.enlaceDemo) aviso(`${d.mensaje}<br><small>Modo demostración: <a href="${encodeURI(d.enlaceDemo)}">abrir enlace</a></small>`, 'ok', true);
      else aviso(d.mensaje, 'ok');
    } catch (err) { aviso(err.message); }
    ocupado(forms.recuperar, false);
  });

  // Restablecer (llega con ?token=...)
  const token = new URLSearchParams(location.search).get('token');
  if (token) mostrar('restablecer');
  forms.restablecer.addEventListener('submit', async e => {
    e.preventDefault();
    const p = $('#n-pass').value;
    if (!PASS(p)) return aviso('La contraseña debe tener 8+ caracteres, con letras y números.');
    ocupado(forms.restablecer, true);
    try {
      await api('/api/auth/restablecer', { token, password: p });
      history.replaceState({}, '', '/');
      mostrar('login');
      aviso('Contraseña actualizada. Ya puedes iniciar sesión.', 'ok');
    } catch (err) { aviso(err.message); }
    ocupado(forms.restablecer, false);
  });
})();
