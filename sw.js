/* QUIRINO FIT — Service Worker (gerado no build) */
const VERSION = '1b9f460832';
const APP_CACHE = 'qf-app-' + VERSION;
const TILE_CACHE = 'qf-tiles';
const PRECACHE = ["./","assets/index-C8KBA5C4.js","assets/index-DqKR8TeE.css","assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","assets/inter-latin-wght-normal-B-_oQOMI.woff2","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon.svg","index.html","manifest.webmanifest"];
const TILE_HOSTS = ['tile.openstreetmap.org'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) =>
      cache.addAll(PRECACHE.map((p) => new Request(p, { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('qf-app-') && k !== APP_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Tiles de mapa: primeiro o cache local (baixado previamente), depois a rede.
  if (TILE_HOSTS.some((h) => url.hostname.endsWith(h))) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const hit = await cache.match(req.url, { ignoreVary: true });
        if (hit) return hit;
        try {
          const res = await fetch(req);
          return res;
        } catch (e) {
          return new Response('', { status: 504, statusText: 'offline' });
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Navegação: app shell em cache (funciona offline).
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(APP_CACHE).then(async (cache) => {
        const cached = (await cache.match('index.html', { ignoreVary: true })) || (await cache.match('./', { ignoreVary: true }));
        if (cached) return cached;
        return fetch(req);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req))
  );
});
