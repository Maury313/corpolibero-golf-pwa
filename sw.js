// CorpoLibero Golf PWA — Service Worker (Offline App Shell + Lazy Audio Cache)
const CACHE_NAME = 'corpolibero-golf-v7';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/data.js',
  './js/db.js',
  './js/demo.js',
  './js/voice.js',
  './audio/manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Let external requests (e.g., YouTube embeds or external MP4s) go directly to network
  if (url.origin !== self.location.origin) return;

  const isAudio = url.pathname.endsWith('.mp3');

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        if (!isAudio) {
          // Refresh app shell assets in background for freshness
          fetch(req)
            .then((res) => {
              if (res && res.status === 200 && res.type === 'basic') {
                caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
              }
            })
            .catch(() => {});
        }
        return cached;
      }
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => isAudio ? new Response('', { status: 404 }) : caches.match('./index.html'));
    })
  );
});
