/* Порция Vision — офлайн-кэш. При обновлении файлов на сайте поменяй VERSION. */
const VERSION = 'v11';
const SCOPE = self.registration.scope;
const PREFIX = 'vision-porcia:' + encodeURIComponent(new URL(SCOPE).pathname) + ':';
const CACHE = PREFIX + VERSION;
const ASSETS = ['./catalog.js','./scan.css','./scan.js','./scan/core.js','./scan/eng.traineddata.gz','./scan/rus.traineddata.gz','./scan/tess.js','./scan/worker.js','./scan/zxing.js','./jewels.js','./winter-trees.png','./crystals.png','./tree-1.mp4','./tree-2.mp4','./tree-3.mp4','./tree-4.mp4','./tree-5.mp4','./tree-6.mp4', './', './index.html', './greet.js', './core.js', './app.js', './story-window.js', './story-window.css', './visual-style.js', './visual-style.css','./refine.css', './activity.css','./preferences.css','./journal.css', './vision.css', './vision.js', './manifest.webmanifest',
  './sfx/drop-01.mp3','./sfx/drop-02.mp3','./sfx/drop-03.mp3','./sfx/drop-04.mp3','./sfx/drop-05.mp3','./sfx/drop-06.mp3','./sfx/drop-07.mp3','./sfx/drop-08.mp3','./sfx/drop-09.mp3','./sfx/drop-10.mp3','./sfx/drop-11.mp3','./sfx/drop-12.mp3',
  './sfx/pop-01.mp3','./sfx/pop-02.mp3','./sfx/pop-03.mp3','./sfx/pop-04.mp3','./sfx/meditate.mp3',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(new URL(u, SCOPE), { cache: 'reload' })))).then(() => self.skipWaiting()));
});
async function cleanCaches() {
  const names = await caches.keys();
  for (const name of names) {
    if (!name.startsWith(PREFIX)) continue;
    const version = name.slice(PREFIX.length);
    if (/^v\d+$/.test(version) && Number(version.slice(1)) < Number(VERSION.slice(1))) {
      await caches.delete(name);
    }
  }
  // v8 общий для домена. Даже вложенная установка может иметь свои файлы в нём.
  const legacy = 'porcia-vision-v8';
  if (names.includes(legacy)) {
    const cache = await caches.open(legacy);
    const urls = new Set(ASSETS.map(u => new URL(u, SCOPE).href));
    for (const request of await cache.keys()) {
      if (urls.has(request.url)) await cache.delete(request);
    }
  }
}
self.addEventListener('activate', e => {
  e.waitUntil(cleanCaches().then(() => self.clients.claim()));
});
// Файлы оболочки обновляются вместе при смене VERSION.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match(new URL('./index.html', SCOPE).href) : null);
    return hit || fetch(req);
  }));
});
