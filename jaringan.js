// Hubungan ke Google Sheets. Hanya aktif kalau alamat di server.js diisi. Kalau kosong, window.SRV tidak ada
// dan aplikasi memakai penyimpanan di perangkat (data.js).
(() => {
  const ALAMAT = window.SERVER_TRIP || '';
  if (!ALAMAT) return;
  const SESI = 'kunci-server';
  let kunci = '', kendaraan = {}, dengar = [];
  try { kunci = sessionStorage.getItem(SESI) || ''; } catch {}
  const simpanKunci = k => { kunci = k; try { k ? sessionStorage.setItem(SESI, k) : sessionStorage.removeItem(SESI); } catch {} };

  const panggil = async (aksi, isi) => {
    const pakai = kunci; let r;
    const batas = new AbortController(), jam = setTimeout(() => batas.abort(), 60000);
    try {
      // Body dikirim sebagai teks biasa, karena Apps Script tidak menjawab permintaan izin (preflight) dari browser.
      r = await (await fetch(ALAMAT, { method: 'POST', body: JSON.stringify({ aksi, kunci: pakai, ...isi }), signal: batas.signal })).json();
    } catch { throw { jaringan: true, pesan: 'Tidak tersambung ke server. Periksa internet, lalu coba lagi.' }; } finally { clearTimeout(jam); }
    if (r.ok) { if (!['masuk', 'awal', 'semua', 'foto'].includes(aksi)) window.SRV.cap++; return r; }
    if (r.kode === 'kunci' && kunci === pakai) { simpanKunci(''); dispatchEvent(new Event('kunci-habis')); }
    throw { kode: r.kode, pesan: r.pesan };
  };

  // Data kendaraan memakai bentuk yang sama dengan data.js, jadi app.js tidak perlu tahu bedanya.
  const kabari = () => { const h = { metadata: { fromCache: false }, docs: Object.keys(kendaraan).map(id => ({ id, data: () => kendaraan[id] })) }; dengar.forEach(fn => fn(h)); };
  const ubah = async daftar => {
    await panggil('mobil', { ubah: daftar });
    kendaraan = { ...kendaraan }; daftar.forEach(x => { if (x.data) kendaraan[x.id] = x.data; else delete kendaraan[x.id]; }); kabari();
  };
  window.SRV = {
    cap: 0, // naik setiap ada perubahan yang selesai dikirim, supaya unduhan yang terlanjur berjalan tidak dipakai
    panggil, ubah, terbuka: () => !!kunci,
    masuk: async pin => { simpanKunci((await panggil('masuk', { pin })).kunci); },
    keluar: () => { simpanKunci(''); kendaraan = {}; kabari(); },
    terima: k => { if (JSON.stringify(k) === JSON.stringify(kendaraan)) return; kendaraan = k; kabari(); },
    db: { collection: () => ({
      doc: id => ({ set: data => ubah([{ id, data }]), update: data => ubah([{ id, data: { ...kendaraan[id], ...data } }]), delete: () => ubah([{ id, data: null }]) }),
      onSnapshot: fn => { dengar.push(fn); setTimeout(kabari, 0); },
    }) },
  };
})();
