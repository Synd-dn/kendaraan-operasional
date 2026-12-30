// Lapisan data. app.js hanya kenal fungsi-fungsi di sini, bukan tempat simpannya.
// Kalau nanti pindah ke Firebase, cukup file ini yang diganti.
(() => {
  const KUNCI = 'kendaraan-operasional-data-v1';
  const pendengar = {};

  const baca = () => {
    try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; }
    catch { return {}; }
  };

  const tulis = isi => {
    try { localStorage.setItem(KUNCI, JSON.stringify(isi)); }
    catch { throw { code: 'quota_exceeded' }; }
  };

  // Kabari tampilan setiap kali data berubah.
  const kabari = nama => {
    const isi = baca()[nama] || {};
    const hasil = {
      metadata: { fromCache: false },
      docs: Object.keys(isi).map(id => ({ id, data: () => isi[id] })),
    };
    (pendengar[nama] || []).forEach(fn => fn(hasil));
  };

  const ubah = (nama, fn) => {
    const semua = baca();
    semua[nama] = semua[nama] || {};
    fn(semua[nama]);
    tulis(semua);
    kabari(nama);
  };

  const collection = nama => ({
    doc: id => ({
      set: async data => ubah(nama, isi => { isi[id] = data; }),
      update: async data => ubah(nama, isi => { isi[id] = { ...isi[id], ...data }; }),
      delete: async () => ubah(nama, isi => { delete isi[id]; }),
    }),
    onSnapshot: fn => {
      (pendengar[nama] = pendengar[nama] || []).push(fn);
      setTimeout(() => kabari(nama), 0);
    },
  });

  // Tab lain di perangkat yang sama ikut ter-update.
  addEventListener('storage', e => {
    if (e.key === KUNCI) Object.keys(pendengar).forEach(kabari);
  });

  window.bukaData = async () => {
    if (window.SRV) return window.SRV.db; // tersambung ke Google Sheets
    localStorage.setItem(KUNCI + '-tes', '1');
    localStorage.removeItem(KUNCI + '-tes');
    navigator.storage?.persist?.(); // minta browser tidak menghapus data
    return { collection };
  };

  window.cadangan = {
    ambil: () => baca().kendaraan || {},
    gabung: baru => ubah('kendaraan', isi => Object.assign(isi, baru)),
  };
})();
