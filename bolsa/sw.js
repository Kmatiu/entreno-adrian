/* Red primero y caché de reserva: sin cobertura la app abre con los últimos datos guardados.
   Solo se tocan las cachés de esta app: github.io se comparte con el entreno y los juegos. */
const C = 'el-parque-2', F = ['./', 'index.html', 'estilo.css', 'empresas.js', 'logica.js', 'guia.js', 'app.js', 'manifest.webmanifest', 'icono-192.png', '../fuentes/barlow-condensed-latin-600-normal.woff2', '../fuentes/barlow-latin-400-normal.woff2', '../fuentes/barlow-latin-600-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('el-parque-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(C), g = await c.match(e.request, { ignoreSearch: true }), red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); if (!g) return red; return Promise.race([red.catch(() => g), new Promise(ok => setTimeout(() => ok(g), 3000))]); })());
});
