const CACHE_NAME = 'corpolibero-golf-v12';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/data.js',
  './js/db.js',
  './js/demo.js',
  './js/demo3d.js',
  './js/vendor/three.module.min.js',
  './js/vendor/GLTFLoader.js',
  './js/vendor/BufferGeometryUtils.js',
  './js/vendor/RoomEnvironment.js',
  './js/vendor/Xbot.glb',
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
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;
  const isAudio = p.endsWith('.mp3');
  const isStaticAsset = isAudio || p.includes('/vendor/') || p.includes('/icons/');

  // Cache-first for heavy immutable assets (neural MP3s, Three.js bundle, icons)
  if (isStaticAsset) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        }).catch(() => isAudio ? new Response('', { status: 404 }) : new Response('', { status: 503 }));
      })
    );
    return;
  }

  // Network-first for HTML, CSS, JS, manifest so phones ALWAYS get the latest UI immediately!
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((cached) => cached || caches.match('./index.html'))
      )
  );
});
