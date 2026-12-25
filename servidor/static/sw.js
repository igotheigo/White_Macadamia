/* Rede primeiro; sem rede, usa a ultima copia da casca (pagina, estilos, codigo). Fotos e contas nunca ficam guardadas aqui. */
const CASCA = 'wm-casca-3';
const ARQ = ['/', '/css/base.css', '/css/mesa.css', '/css/camera.css', '/css/telas.css', '/js/app.js', '/js/nucleo.js', '/js/cameras.js', '/js/pontos.js', '/js/filtros.js', '/js/mesa.js', '/js/camera.js', '/js/envio.js', '/js/galeria.js', '/js/ajustes.js', '/fontes/caveat.woff2', '/fontes/maquina.woff2', '/fontes/madeira.woff2', '/icones/icone.svg', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CASCA).then((c) => c.addAll(ARQ))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CASCA).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !ARQ.includes(u.pathname)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CASCA).then((k) => k.put(u.pathname, c))); } return r; }).catch(() => caches.match(u.pathname).then((r) => r || Response.error())));
});
