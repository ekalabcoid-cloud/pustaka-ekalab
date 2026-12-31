/* Service worker: hanya menyimpan aset tampilan. Data dan berkas dari server tidak pernah disimpan di sini.
   Naikkan VERSI setiap kali tampilan diperbarui. */
const VERSI = 'pustaka-1.4.0';
const ASET = ['./', 'index.html', 'privasi.html', 'ketentuan.html', 'css/style.css', 'js/tema.js', 'js/api.js', 'js/ui.js', 'js/pratinjau.js', 'js/halaman.js', 'js/app.js', 'img/logo.png', 'img/logo-nama.png', 'fonts/inter.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('pustaka-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const jaringan = () => fetch(e.request).then((r) => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then((c) => c.put(e.request, s)); } return r; });
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/js/config.js')) e.respondWith(jaringan().catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
  else e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || jaringan()));
});
