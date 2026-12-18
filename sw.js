'use strict';
// Offline support: serve from cache, refresh the cache in the background.
const CACHE = 'turathna-v2';
const ASSETS = [
  './', 'index.html', 'css/style.css', 'icon.svg', 'manifest.webmanifest',
  'fonts/Tajawal-Regular.ttf', 'fonts/Tajawal-Bold.ttf', 'fonts/Amiri-Bold.ttf',
  'js/util.js', 'js/store.js', 'js/sound.js', 'js/progress.js', 'js/recorder.js', 'js/drum.js',
  'js/melody.js', 'js/ear.js', 'js/songs.js', 'js/archive.js', 'js/organ.js', 'js/passport.js',
  'js/home.js', 'js/app.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }
    const res = await fresh;
    return res || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});
