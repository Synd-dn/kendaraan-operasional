// Unduh dan pulihkan data, plus pendaftaran service worker.
(() => {
  const $ = id => document.getElementById(id);
  const kabar = teks => { $('ci').textContent = teks; };
  const JENIS = ['Gran Max', 'CDE engkel', 'CDD', 'CDD Long', 'Motor'];
  let siap = null;

  $('cu').onclick = async () => {
    const data = window.cadangan.ambil();
    const jumlah = Object.keys(data).length;
    if (!jumlah) return kabar('Belum ada kendaraan yang bisa dicadangkan.');
    const isi = JSON.stringify({ aplikasi: 'kendaraan-operasional', versi: 1, dibuat: new Date().toISOString(), kendaraan: data }, null, 2);
    const file = new File([isi], 'cadangan-kendaraan.json', { type: 'application/json' });
    const hp = matchMedia('(pointer: coarse)').matches;
    if (hp && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return kabar(jumlah + ' kendaraan dicadangkan.'); }
      catch (e) { if (e.name === 'AbortError') return kabar('Cadangan dibatalkan.'); }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    kabar(jumlah + ' kendaraan dicadangkan.');
  };

  $('cr').onclick = () => {
    if (!siap) return $('cf').click();
    const jumlah = Object.keys(siap).length;
    try { window.cadangan.gabung(siap); kabar(jumlah + ' kendaraan dipulihkan.'); }
    catch { kabar('Gagal menyimpan. Penyimpanan perangkat penuh.'); }
    siap = null;
    $('cr').textContent = 'Pulihkan dari file';
  };

  $('cf').onchange = async () => {
    const file = $('cf').files[0];
    $('cf').value = '';
    if (!file) return;
    try {
      const isi = JSON.parse(await file.text());
      const data = isi.aplikasi === 'kendaraan-operasional' ? isi.kendaraan : null;
      const daftar = Object.entries(data || {});
      const sah = daftar.length && daftar.every(([id, d]) => /^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$/.test(id) && d && JENIS.includes(d.jenis));
      if (!sah) throw 0;
      const lama = window.cadangan.ambil();
      const timpa = daftar.filter(([id]) => lama[id]).length;
      siap = Object.fromEntries(daftar);
      $('cr').textContent = 'Ya, pulihkan ' + daftar.length + ' kendaraan';
      kabar(timpa ? timpa + ' plat sudah ada dan akan ditimpa.' : 'Tekan sekali lagi untuk memulihkan.');
    } catch { kabar('File ini bukan cadangan kendaraan yang benar.'); }
  };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
