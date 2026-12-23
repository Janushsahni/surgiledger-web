const CACHE = 'surgiledger-shell-v1';
const CORE = [
  '/',
  '/features',
  '/security',
  '/download',
  '/iphone',
  '/docs',
  '/contact',
  '/privacy',
  '/terms',
  '/styles.css',
  '/app.js',
  '/manifest.json',
  '/assets/icon.png',
  '/assets/apple-touch-icon.png',
  '/assets/icon-192.png',
  '/assets/home-dark.webp',
  '/assets/home-light.webp',
  '/assets/menu.webp',
  '/assets/patient.webp',
  '/assets/reminders.webp',
  '/assets/tools.webp',
  '/assets/dashboard.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => cached || caches.match('/'));
      return cached || network;
    })
  );
});
