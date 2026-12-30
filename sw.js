// Membuat aplikasi tetap terbuka saat tidak ada internet.
// Semua file satu versi disimpan sekaligus, jadi file lama dan baru tidak pernah tercampur.
// Data trip, qty, dan foto TIDAK ada di sini, jadi ganti versi tidak menyentuh data.
const VERSI = '30';
const AWALAN = 'kendaraan-operasional-';
const CACHE = AWALAN + 'v' + VERSI;
const NASKAH = ['server.js', 'jaringan.js', 'data.js', 'app.js', 'pin.js', 'laporan.js', 'trip.js', 'cadangan.js'].map(f => f + '?v=' + VERSI);
const FILE = ['index.html', ...NASKAH, 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-180.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const isi = await Promise.all(FILE.map(f => fetch(f, { cache: 'reload' })));
    if (isi.some(r => !r.ok)) throw new Error('file belum lengkap');
    // index.html harus dari versi yang sama. Kalau belum, versi lama tetap dipakai dan dicoba lagi nanti.
    if (!(await isi[0].clone().text()).includes('data-versi="' + VERSI + '"')) throw new Error('versi belum sama');
    const c = await caches.open(CACHE);
    await Promise.all(isi.map((r, i) => c.put(FILE[i], r)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  // Hanya hapus cache milik aplikasi ini. Project GitHub Pages lain satu alamat dengan ini.
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith(AWALAN) && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), halaman = e.request.mode === 'navigate';
    return (await c.match(halaman ? 'index.html' : e.request)) || fetch(e.request);
  })());
});
