const VERSION = 'dev';
const PRECACHE = [];
const CACHE = `lifted-${VERSION}`;

const scoped = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map(scoped)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => keys.filter((key) => key.startsWith('lifted-') && key !== CACHE))
      .then((old) => Promise.all(old.map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// A cached response keeps its own URL, so rewrap it: workers read their config from the request URL.
const cached = (request) =>
  caches.match(request, { ignoreSearch: true }).then((hit) => hit && new Response(hit.body, hit));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => cached(request).then((hit) => hit ?? caches.match(scoped('404.html')))),
    );
    return;
  }
  event.respondWith(cached(request).then((hit) => hit ?? fetch(request)));
});
