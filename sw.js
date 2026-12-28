// Membuat aplikasi tetap terbuka saat tidak ada internet.
// Internet didahulukan supaya versi baru langsung terpakai; cache jadi cadangan.
const AWALAN = 'kendaraan-operasional-';
const CACHE = AWALAN + 'v1';
const FILE = ['./', 'index.html', 'app.js', 'data.js', 'cadangan.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Hanya hapus cache milik aplikasi ini. Project GitHub Pages lain satu alamat dengan ini.
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith(AWALAN) && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const milik = url.origin === location.origin;
  const huruf = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (e.request.method !== 'GET' || (!milik && !huruf)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const lama = await cache.match(e.request, { ignoreSearch: milik });
    if (huruf && lama) return lama;
    const ambil = fetch(e.request).then(r => {
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    });
    if (!lama) return ambil;
    ambil.catch(() => {});
    const lambat = new Promise(ok => setTimeout(() => ok(lama), 3000));
    return Promise.race([ambil.catch(() => lama), lambat]);
  })());
});
