/* NoteHub service worker: fast shell + offline for the app itself. Books are streamed, never cached here. */
const V = 'notehub-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.headers.has('range')) return;                                  // PDF range streaming: leave to the network
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('.pdf')) return;                              // never cache the big books
    if (u.pathname.includes('/books/covers/') || u.pathname.includes('/icons/')) {   // cache-first
      e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(req, c)); return n; }))); return;
    }
    e.respondWith(fetch(req).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(req, c)); return n; }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))); return;  // network-first
  }
  if (/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(u.host)) {   // libs & fonts: stale-while-revalidate
    e.respondWith(caches.match(req).then(r => { const f = fetch(req).then(n => { const c = n.clone(); caches.open(V).then(x => x.put(req, c)); return n; }).catch(() => r); return r || f; }));
  }
});
