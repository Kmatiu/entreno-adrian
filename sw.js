/* Red primero y caché de reserva: en el box, sin cobertura, la web sigue abriendo.
   Solo se borran las cachés de esta web: github.io se comparte con los juegos. */
const C = 'entreno-adrian-2';
const F = ['./', 'index.html', 'estilo.css', 'datos/programa.js', 'js/logica.js', 'js/dibujos.js', 'js/reloj.js', 'js/app.js', 'manifest.webmanifest', 'icono.svg', 'icono-192.png', 'fuentes/barlow-condensed-latin-600-normal.woff2', 'fuentes/barlow-latin-400-normal.woff2', 'fuentes/barlow-latin-600-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('entreno-adrian-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    const guardada = await c.match(e.request, { ignoreSearch: true });
    // Con cobertura mala la red ni responde ni falla: a los 3 s se tira de caché.
    const red = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!guardada) return red;
    return Promise.race([red.catch(() => guardada), new Promise(ok => setTimeout(() => ok(guardada), 3000))]);
  })());
});
