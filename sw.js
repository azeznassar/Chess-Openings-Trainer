// Keeps a copy of the app so it opens offline. Fresh files are used whenever there is a connection.
const CACHE = 'chess-openings-v10';
const FILES = ['./', 'index.html', 'app.js', 'openings.js', 'chess.js', 'stockfish.js', 'qrcode.js', 'jsqr.js', 'manifest.webmanifest',
  'fonts/rubik.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
const FIXED = /stockfish\.js$|\.woff2$|\.png$/; // rarely change, so serve from the cache first

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('chess-openings-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request, {ignoreSearch: true});
    if (hit && FIXED.test(url.pathname)) return hit;
    try {
      const res = await fetch(url.href, {cache: 'no-cache'});
      if (res.ok) await cache.put(url.origin + url.pathname, res.clone());
      return res;
    } catch (err) {
      return hit || (e.request.mode === 'navigate' && await cache.match('./')) || Response.error();
    }
  })());
});
