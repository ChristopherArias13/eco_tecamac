// Mapa de México con puntos ambientales (Leaflet + OpenStreetMap)
(() => {
  const { $, esc, toast } = EcoUI;
  const CAT = {
    agua: { n: '💧 Agua', c: '#0284c7' },
    suelo: { n: '🌍 Suelo y subsuelo', c: '#a16207' },
    residuos: { n: '🗑️ Residuos', c: '#dc2626' },
    aire: { n: '🌫️ Aire y clima', c: '#64748b' },
    bio: { n: '🌳 Biodiversidad', c: '#16a34a' }
  };
  const PUNTOS = [
    { n: 'Tecámac', e: 'Estado de México', lat: 19.713, lng: -98.97, cat: 'residuos', t: 'Municipio de rápido crecimiento urbano: aumenta la presión sobre el agua, el drenaje y el manejo de residuos. ¡Aquí nace eco_tecamac!' },
    { n: 'Ex Lago de Texcoco', e: 'Estado de México', lat: 19.49, lng: -98.97, cat: 'agua', t: 'Antiguo lago de la cuenca de México, hoy con proyectos de restauración de humedales que sirven de refugio a aves migratorias y ayudan a regular inundaciones.' },
    { n: 'Acuífero del Valle de México', e: 'CDMX y Edomex', lat: 19.4, lng: -99.1, cat: 'suelo', t: 'La extracción de agua subterránea supera la recarga natural, lo que contribuye al hundimiento del suelo en varias zonas de la ciudad.' },
    { n: 'Bordo Poniente', e: 'Estado de México', lat: 19.47, lng: -99.0, cat: 'residuos', t: 'Uno de los rellenos sanitarios más grandes de América Latina, cerrado en 2011. Muestra la importancia de reducir y aprovechar los residuos.' },
    { n: 'Río Lerma', e: 'Edomex–Guanajuato', lat: 19.3, lng: -99.5, cat: 'agua', t: 'Cuenca muy presionada por descargas industriales, urbanas y agrícolas, y por la extracción de agua.' },
    { n: 'Río Santiago / El Salto', e: 'Jalisco', lat: 20.52, lng: -103.18, cat: 'agua', t: 'Zona con graves problemas de contaminación por descargas industriales y urbanas; comunidades han exigido su saneamiento.' },
    { n: 'Lago de Chapala', e: 'Jalisco–Michoacán', lat: 20.28, lng: -103.0, cat: 'agua', t: 'El lago natural más grande de México enfrenta variaciones de nivel, azolve y contaminación en su cuenca.' },
    { n: 'Río Atoyac', e: 'Puebla–Tlaxcala', lat: 19.2, lng: -98.2, cat: 'agua', t: 'Uno de los ríos más contaminados del centro del país por descargas urbanas e industriales.' },
    { n: 'Río Sonora', e: 'Sonora', lat: 30.2, lng: -110.4, cat: 'suelo', t: 'En 2014 un derrame de sulfato de cobre de una mina contaminó el río y afectó a comunidades y suelos agrícolas.' },
    { n: 'Zona agrícola de Chihuahua', e: 'Chihuahua', lat: 28.4, lng: -105.5, cat: 'suelo', t: 'Varias zonas del norte del país enfrentan sobreexplotación de acuíferos por la agricultura y la sequía.' },
    { n: 'Alto Golfo de California', e: 'Baja California–Sonora', lat: 31.3, lng: -114.7, cat: 'bio', t: 'Hábitat de la vaquita marina, uno de los mamíferos marinos más amenazados del mundo, afectado por la pesca ilegal.' },
    { n: 'Cuatro Ciénegas', e: 'Coahuila', lat: 26.99, lng: -102.07, cat: 'bio', t: 'Oasis en el desierto con una biodiversidad única y especies que solo existen ahí; su equilibrio depende del agua.' },
    { n: 'Reserva de la Biosfera Mariposa Monarca', e: 'Michoacán–Edomex', lat: 19.56, lng: -100.28, cat: 'bio', t: 'Santuario donde hiberna la mariposa monarca; la tala ilegal y el cambio de uso de suelo son amenazas importantes.' },
    { n: 'Selva Lacandona', e: 'Chiapas', lat: 16.75, lng: -91.1, cat: 'bio', t: 'Una de las selvas tropicales más biodiversas del país, presionada por la deforestación y el cambio de uso de suelo.' },
    { n: 'Pantanos de Centla', e: 'Tabasco', lat: 18.35, lng: -92.65, cat: 'bio', t: 'Gran humedal que almacena carbono, protege de inundaciones y alberga fauna como el manatí.' },
    { n: 'Caribe mexicano', e: 'Quintana Roo', lat: 21.16, lng: -86.85, cat: 'aire', t: 'Las costas reciben grandes arribazones de sargazo, relacionadas con cambios en el océano; afectan playas, turismo y ecosistemas.' },
    { n: 'Zona Metropolitana del Valle de México', e: 'CDMX y Edomex', lat: 19.43, lng: -99.13, cat: 'aire', t: 'Por su población y tráfico vehicular, el ozono y las partículas son retos de calidad del aire; existen contingencias ambientales.' },
    { n: 'Península de Yucatán (cenotes)', e: 'Yucatán', lat: 20.7, lng: -88.57, cat: 'suelo', t: 'Su suelo calizo deja pasar el agua rápidamente al subsuelo, por eso un derrame o fosa mal sellada puede contaminar los cenotes y el acuífero.' }
  ];

  let mapa, capa, iniciado = false, filtro = 'todos', yo;

  function iniciar() {
    mapa = L.map('mapa', { minZoom: 4, zoomControl: true }).setView([23.6, -102.5], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(mapa);
    mapa.setMaxBounds([[5, -125], [36, -78]]);
    capa = L.layerGroup().addTo(mapa);
    pintar();
    iniciado = true;
  }

  function pintar() {
    capa.clearLayers();
    const lista = $('#lista-pts');
    lista.innerHTML = '';
    PUNTOS.filter(p => filtro === 'todos' || p.cat === filtro).forEach(p => {
      const m = L.circleMarker([p.lat, p.lng], { radius: 10, color: '#fff', weight: 2, fillColor: CAT[p.cat].c, fillOpacity: .95 }).addTo(capa);
      m.bindPopup(`<h4>${esc(p.n)}</h4><small>${esc(p.e)} · ${CAT[p.cat].n}</small><p style="margin-top:.4rem">${esc(p.t)}</p>`);
      const d = document.createElement('div');
      d.className = 'pt';
      d.innerHTML = `<b>${esc(p.n)}</b><small>${esc(p.e)} · ${CAT[p.cat].n}</small>`;
      d.addEventListener('click', () => { mapa.flyTo([p.lat, p.lng], 8, { duration: .9 }); m.openPopup(); });
      lista.appendChild(d);
    });
  }

  const f = $('#filtros');
  [['todos', '🌎 Todos'], ...Object.entries(CAT).map(([k, v]) => [k, v.n])].forEach(([k, n]) => {
    const b = document.createElement('button');
    b.className = 'chip' + (k === 'todos' ? ' activo' : '');
    b.textContent = n;
    b.addEventListener('click', () => {
      filtro = k;
      f.querySelectorAll('.chip').forEach(c => c.classList.toggle('activo', c === b));
      pintar();
    });
    f.appendChild(b);
  });

  $('#btn-ubicar').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Tu navegador no permite ubicación.');
    navigator.geolocation.getCurrentPosition(pos => {
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (yo) yo.remove();
      yo = L.marker(ll).addTo(mapa).bindPopup('📍 Estás aquí').openPopup();
      mapa.flyTo(ll, 10);
    }, () => toast('No se pudo obtener tu ubicación.'));
  });

  document.addEventListener('seccion', e => {
    if (e.detail !== 'mapa') return;
    if (!iniciado) iniciar();
    setTimeout(() => mapa.invalidateSize(), 120);
  });
})();
// Si el usuario llega directo a #mapa (el evento ya pasó), inicializa ahora
if (location.hash === '#mapa') document.dispatchEvent(new CustomEvent('seccion', { detail: 'mapa' }));
