/* Service worker: makes the app installable and fully usable offline.
 * Bump VERSION whenever app files change so clients pick up the new shell. */
const VERSION = 'rw-v1';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './css/style.css', './js/db.js', './js/app.js',
  './assets/header.jpg', './assets/footer.jpg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase API traffic (Firestore/Auth) must go to the network; the SDK has its own offline cache.
  if (url.hostname.endsWith('googleapis.com')) return;
  const isShell = url.origin === location.origin;
  const isSdk = url.hostname === 'www.gstatic.com';
  if (!isShell && !isSdk) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: isShell }).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      });
      // cache-first, refresh in background
      return hit ? (net.catch(() => {}), hit) : net.catch(() => caches.match('./index.html'));
    })
  );
});
