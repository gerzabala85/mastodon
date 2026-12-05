// Service worker: app shell offline, audio guardado en el dispositivo con soporte de Range
const VERSION = 'sb-v1';
const SHELL = `${VERSION}-shell`;
const AUDIO = 'sb-audio';
const IMG = 'sb-img';
const API = 'sb-api';
const SHELL_FILES = ['/', '/index.html', '/app.css', '/app.js', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.endsWith('-shell') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function rangeResponse(cached, rangeHeader) {
  const blob = await cached.blob();
  const type = cached.headers.get('Content-Type') || 'audio/mp4';
  const size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  if (!m) return new Response(blob, { status: 200, headers: { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' } });
  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : size - 1;
  start = Math.max(0, start); end = Math.min(size - 1, end);
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Portadas de YouTube
  if (url.hostname === 'i.ytimg.com') {
    e.respondWith(caches.open(IMG).then(async (c) => (await c.match(req)) || fetch(req).then((r) => { c.put(req, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return;

  // Audio guardado en el dispositivo
  if (/^\/api\/tracks\/[^/]+\/audio$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cached = await caches.match(url.pathname, { cacheName: AUDIO });
      if (cached) return rangeResponse(cached, req.headers.get('Range'));
      return fetch(req);
    })());
    return;
  }
  // Portadas de la biblioteca
  if (/^\/api\/tracks\/[^/]+\/cover$/.test(url.pathname)) {
    e.respondWith(caches.open(IMG).then(async (c) => {
      const hit = await c.match(url.pathname + url.search);
      const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaqueredirect' || r.redirected) c.put(url.pathname + url.search, r.clone()); return r; }).catch(() => hit || Response.error());
      return hit || net;
    }));
    return;
  }
  // Datos de la biblioteca: red primero, caché si no hay conexión
  if (['/api/library', '/api/history', '/api/session', '/api/stats'].includes(url.pathname) || /^\/api\/tracks\/[^/]+\/(lyrics|peaks)$/.test(url.pathname)) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) caches.open(API).then((c) => c.put(req, r.clone())); return r; })
      .catch(async () => (await caches.match(req, { cacheName: API })) || new Response(JSON.stringify({ offline: true }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  if (url.pathname.startsWith('/api/')) return;

  // App shell: red primero para HTML, caché con actualización en segundo plano para el resto
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(async () => (await caches.match('/index.html')) || Response.error()));
    return;
  }
  e.respondWith(caches.open(SHELL).then(async (c) => {
    const hit = await c.match(req);
    const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
