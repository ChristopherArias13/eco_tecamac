// Utilidades de cookies del lado del cliente (duración siempre entre 30 y 100 días)
window.Eco = {
  setCookie(nombre, valor, dias) {
    dias = Math.min(100, Math.max(30, (dias | 0) || 30));
    const exp = new Date(Date.now() + dias * 864e5).toUTCString();
    document.cookie = `${nombre}=${encodeURIComponent(valor)};expires=${exp};path=/;SameSite=Lax` + (location.protocol === 'https:' ? ';Secure' : '');
  },
  getCookie(nombre) {
    const m = document.cookie.match(new RegExp('(?:^|; )' + nombre + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  },
  aplicarTema() {
    const t = this.getCookie('eco_tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
    document.documentElement.dataset.tema = t;
  },
  alternarTema() {
    const nuevo = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
    this.setCookie('eco_tema', nuevo, 60); // preferencia visual guardada 60 días
    document.documentElement.dataset.tema = nuevo;
    return nuevo;
  }
};
Eco.aplicarTema();
