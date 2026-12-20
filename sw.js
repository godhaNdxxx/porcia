/* Порция — офлайн-кэш. При обновлении файлов на сайте поменяй VERSION. */
const VERSION = 'porcia-v49';
const ASSETS = ['./jewels.js','./winter-trees.png','./crystals.png','./tree-1.mp4','./tree-2.mp4','./tree-3.mp4','./tree-4.mp4','./tree-5.mp4','./tree-6.mp4', './', './index.html', './greet.js', './core.js', './app.js', './story-window.js', './story-window.css', './visual-style.js', './visual-style.css','./refine.css', './activity.css','./preferences.css','./journal.css', './manifest.webmanifest',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('porcia-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Файлы оболочки обновляются вместе при смене VERSION.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    return hit || fetch(req);
  }));
});
