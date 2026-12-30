// Cadangan data. Ada dua lapis:
// 1. File ZIP yang diunduh: semua data dan foto. Ini yang aman kalau HP hilang atau data browser terhapus.
// 2. Salinan harian otomatis di perangkat ini, tanpa foto. Untuk mengembalikan data yang tidak sengaja terhapus atau berubah.
(() => {
  const $ = id => document.getElementById(id);
  const kabar = teks => { $('ci').textContent = teks; };
  const JENIS = ['Gran Max', 'CDE engkel', 'CDD', 'CDD Long', 'Motor', 'Tim motor'];
  const INGATKAN = 3; // hari
  const angka = n => n.toLocaleString('id-ID');
  const waktu = ms => new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  let siap = null;

  const terakhir = () => { try { return Number(localStorage.getItem('cadangan-terakhir')) || 0; } catch { return 0; } };
  const tulisStatus = async () => {
    if (window.SRV) {
      const n = await window.arsip.antre().catch(() => 0);
      $('cs1').textContent = 'Data tersimpan di Google Sheets, dan foto di Google Drive.' + (n ? ` ${angka(n)} data di HP ini belum terkirim, jangan hapus aplikasinya dulu.` : ' Semua data di HP ini sudah terkirim.'); $('cs1').style.color = n ? 'var(--red)' : '';
      $('cs2').textContent = 'Pulihkan dari file hanya untuk memasukkan data kendaraan dan tim dari cadangan lama.'; $('cu').hidden = $('cw').hidden = true; return;
    }
    const t = terakhir(), n = await window.arsip.jumlah().catch(() => null), hari = Math.floor((Date.now() - t) / 864e5);
    const perlu = n && n.trip + n.muatan > 0 && (!t || hari >= INGATKAN);
    $('cs1').textContent = (n ? `Di perangkat ini ada ${angka(n.trip)} trip, ${angka(n.foto)} foto, dan ${angka(n.muatan)} catatan qty. ` : '') + (t ? `Terakhir diunduh ${waktu(t)}.` : 'Belum pernah diunduh.');
    $('cs1').style.color = perlu ? 'var(--red)' : '';
    $('ci2').hidden = !perlu; $('ci2').textContent = t ? `Cadangan terakhir ${hari} hari lalu. Unduh lagi di bawah ini.` : 'Data belum pernah dicadangkan. Unduh di bawah ini.';
    const s = await window.arsip.salinan().catch(() => []);
    $('ch1').innerHTML = s.map(x => `<option value="${Number(x.id)}">${waktu(x.id)}, ${x.trip} trip, ${x.muatan} qty</option>`).join('');
    $('cw').hidden = !s.length;
  };

  // ---------- Unduh ----------
  $('cu').onclick = async () => {
    $('cu').disabled = true; kabar('Menyiapkan cadangan…');
    try {
      const data = { ...(await window.arsip.ambil()), kendaraan: window.KENDARAAN || {} }, foto = await window.arsip.kunciFoto(), kini = new Date();
      if (!data.trip.length && !data.muatan.length && !Object.keys(data.kendaraan).length) { kabar('Belum ada data yang bisa dicadangkan.'); return; }
      const isi = [['data.json', JSON.stringify({ aplikasi: 'kendaraan-operasional', versi: 2, dibuat: kini.toISOString(), ...data })]];
      for (const id of foto) { const b = await window.arsip.foto(id); if (b) isi.push([`foto/${id}.jpg`, b]); }
      const dua = x => String(x).padStart(2, '0'), nama = `Cadangan kendaraan ${kini.getFullYear()}-${dua(kini.getMonth() + 1)}-${dua(kini.getDate())} ${dua(kini.getHours())}.${dua(kini.getMinutes())}.zip`;
      if (!await window.simpanFile(nama, await window.buatZip(isi))) { kabar('Cadangan dibatalkan.'); return; }
      try { localStorage.setItem('cadangan-terakhir', Date.now()); } catch {}
      kabar(`Cadangan berisi ${angka(data.trip.length)} trip, ${angka(isi.length - 1)} foto, ${angka(data.muatan.length)} catatan qty, dan ${angka(Object.keys(data.kendaraan).length)} data kendaraan. Simpan di Google Drive atau laptop.`);
      await tulisStatus();
    } catch (e) { kabar((e && e.pesan) || 'Gagal membuat cadangan. Coba lagi.'); }
    finally { $('cu').disabled = false; }
  };

  // ---------- Pulihkan ----------
  const teks = (x, n = 80) => typeof x === 'string' && x.length <= n;
  const TANGGAL = /^\d{4}-\d{2}-\d{2}$/, ID = /^[\w-]{1,60}$/;
  const orang = a => Array.isArray(a) && a.every(o => o && teks(o.nama) && (o.qty === undefined || o.qty === null || Number.isFinite(o.qty)));
  // Isi file diperiksa dulu, supaya file rusak atau file lain tidak merusak data yang ada.
  const periksa = d => {
    const gudang = (d.gudang || []).filter(g => g && /^[A-Z0-9]{2,12}$/.test(g.kode) && teks(g.nama)), kenal = [...window.arsip.gudang(), ...gudang.map(g => g.kode)];
    const trip = (d.trip || []).filter(t => t && ID.test(t.id) && teks(t.supir) && teks(t.plat) && kenal.includes(t.gudang) && Number.isFinite(t.waktu) && Number.isFinite(t.kirim) && ['cek', 'sah', 'tolak'].includes(t.status) && teks(t.alasan || ''));
    const muatan = (d.muatan || []).filter(m => m && TANGGAL.test(m.hari) && teks(m.plat) && m.id === m.hari + '|' + m.plat && orang(m.akun));
    const tim = (d.tim || []).filter(t => t && teks(t.plat) && orang(t.akun));
    const kendaraan = Object.fromEntries(Object.entries(d.kendaraan || {}).filter(([id, x]) => /^([A-Z]{1,2}\d{1,4}[A-Z]{0,3}|TIMMOTOR[A-Z0-9]+)$/.test(id) && x && JENIS.includes(x.jenis)));
    const masuk = trip.length + muatan.length + tim.length + Object.keys(kendaraan).length, semua = (d.trip || []).length + (d.muatan || []).length + (d.tim || []).length + Object.keys(d.kendaraan || {}).length;
    return { data: { trip, muatan, tim, kendaraan, gudang }, masuk, buang: semua - masuk };
  };
  const batal = () => { siap = null; $('cr').textContent = 'Pulihkan dari file'; };
  $('cr').onclick = async () => {
    if (!siap) return $('cf').click();
    const { data, foto } = siap; batal(); $('cr').disabled = true; kabar('Memulihkan…');
    try {
      if (window.SRV) { await window.pulihkanKendaraan(data.kendaraan); kabar(`${angka(Object.keys(data.kendaraan).length)} data kendaraan masuk ke Google Sheets.${data.trip.length + data.muatan.length ? ' Trip dan qty di file ini tidak dikirim.' : ''}`); $('cr').disabled = false; return; }
      await window.arsip.buatSalinan(true); // kalau ternyata salah file, masih bisa dikembalikan
      window.arsip.tambahGudang(data.gudang); await window.pulihkanKendaraan(data.kendaraan); await window.arsip.pulihkan(data);
      const ada = new Set(data.trip.map(t => t.id)); let n = 0;
      for (const f of foto) { const id = f.nama.slice(5, -4); if (ada.has(id)) { await window.arsip.simpanFoto(id, f.ambil('image/jpeg')); n++; } }
      await window.arsip.segar(); await tulisStatus();
      kabar(`Dipulihkan: ${angka(data.trip.length)} trip, ${angka(n)} foto, ${angka(data.muatan.length)} catatan qty, dan ${angka(Object.keys(data.kendaraan).length)} data kendaraan.`);
    } catch (e) { kabar((e && e.pesan) || 'Gagal memulihkan. Penyimpanan perangkat mungkin penuh.'); }
    $('cr').disabled = false;
  };
  $('cf').onchange = async () => {
    const file = $('cf').files[0]; $('cf').value = '';
    if (!file) return;
    batal(); kabar('Membaca file…');
    try {
      let isi, foto = [];
      if (/\.json$/i.test(file.name)) isi = JSON.parse(await file.text()); // cadangan versi lama
      else { const daftar = await window.bacaZip(file), d = daftar.find(x => x.nama === 'data.json'); foto = daftar.filter(x => /^foto\/[\w-]+\.jpg$/.test(x.nama)); isi = JSON.parse(await d.ambil('text/plain').text()); }
      if (isi.aplikasi !== 'kendaraan-operasional') throw 0;
      const h = periksa(isi); if (!h.masuk) throw 0;
      siap = { data: h.data, foto }; $('cr').textContent = 'Ya, pulihkan';
      kabar(`File ini berisi ${angka(h.data.trip.length)} trip, ${angka(foto.length)} foto, ${angka(h.data.muatan.length)} catatan qty, dan ${angka(Object.keys(h.data.kendaraan).length)} data kendaraan.${isi.dibuat ? ' Dibuat ' + waktu(Date.parse(isi.dibuat)) + '.' : ''}${h.buang ? ` ${h.buang} data rusak dilewati.` : ''} Data yang sama akan ditimpa, data lain tetap ada. Tekan sekali lagi untuk memulihkan.`);
    } catch { kabar('File ini bukan cadangan yang benar, atau filenya rusak.'); }
  };

  // ---------- Salinan harian otomatis ----------
  let yakin = false;
  $('ch2').onclick = async () => {
    if (!yakin) { yakin = true; $('ch2').textContent = 'Ya, kembalikan'; kabar('Data yang terhapus akan muncul lagi, dan data yang sama kembali seperti di salinan itu. Foto yang sudah terhapus tidak ikut kembali.'); return; }
    yakin = false; $('ch2').textContent = 'Kembalikan';
    try {
      const s = await window.arsip.ambilSalinan(Number($('ch1').value)); if (!s) throw 0;
      await window.arsip.buatSalinan(true); window.arsip.tambahGudang(s.gudang || []); await window.pulihkanKendaraan(s.kendaraan || {}); await window.arsip.pulihkan(s); await window.arsip.segar(); await tulisStatus();
      kabar('Data sudah dikembalikan ke salinan ' + waktu(s.id) + '.');
    } catch (e) { kabar((e && e.pesan) || 'Gagal mengembalikan salinan.'); }
  };
  $('ch1').onchange = () => { yakin = false; $('ch2').textContent = 'Kembalikan'; };
  $('d-n3').addEventListener('click', tulisStatus);
  addEventListener('arsip', tulisStatus); setTimeout(tulisStatus, 1500);

  // ---------- Versi baru ----------
  // Hanya di aplikasi GitHub. Halaman tidak dimuat ulang sendiri, supaya isian yang sedang diketik tidak hilang.
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) {
    const lama = navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (lama) $('baru').hidden = false; });
    $('baru').onclick = () => location.reload();
  }
})();
