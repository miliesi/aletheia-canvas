// Keeps a copy of the app so that it opens without internet. Online, the newest version always wins.
const CACHE = 'aletheia-canvas';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'assets/logo.png', 'assets/icon.png', 'assets/inter.woff2', 'assets/montserrat.woff2', 'assets/literata.woff2', 'assets/literata-italic.woff2', 'assets/playwrite-ro.woff2',
  ...['geom', 'model', 'passage', 'mindmap', 'diagram', 'render', 'storage', 'templates', 'qr', 'sync', 'link', 'session', 'app', 'minimap', 'help', 'ui', 'live'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
