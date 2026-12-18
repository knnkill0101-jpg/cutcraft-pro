const CACHE_NAME = 'cutcraft-v2-2ba0788e65';
const PRECACHE_URLS = [
  "./",
  "./assets/icon-192-KG3a0iS2.png",
  "./assets/index-C9DzEh0Z.js",
  "./assets/index-CG5Wsl-E.css",
  "./assets/muxer-DaZBAdSD.js",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-64.png",
  "./icons/icon-1024.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const lowerPath = url.pathname.toLowerCase();
  if (lowerPath.endsWith('.mobileconfig') || lowerPath.endsWith('/ios-kur.html')) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedIndex =
          (await cache.match('./index.html')) ||
          (await cache.match('./'));

        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put('./index.html', res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => undefined);

        if (cachedIndex) {
          event.waitUntil(networkFetch);
          return cachedIndex;
        }
        const net = await networkFetch;
        return net || Response.error();
      })(),
    );
    return;
  }

  const isImmutableAsset =
    lowerPath.includes('/assets/') || lowerPath.includes('/icons/');

  if (isImmutableAsset) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.status === 200) {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || (await networkFetch) || Response.error();
    })(),
  );
});
