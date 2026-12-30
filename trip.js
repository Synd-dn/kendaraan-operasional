// Menu Trip dan Database. Kalau alamat di server.js diisi, data masuk ke Google Sheets dan foto ke Drive.
// Kalau kosong, menu ini jalan sebagai uji coba dan datanya hanya ada di perangkat ini.
{
  const $ = id => document.getElementById(id);
  const aman = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const angka = n => n.toLocaleString('id-ID');
  const rupiah = n => 'Rp' + angka(n);
  const bulatPersen = p => angka(Math.floor(p * 100 + 1e-9)) + '%'; // ke bawah, supaya 49,9% tidak tertulis 50%
  const dua = n => String(n).padStart(2, '0');

  // ---------- Aturan. Ubah di sini kalau keputusannya berubah. ----------
  // Daftar gudang. Yang di sini hanya isi awal, selanjutnya mengikuti Database > Data lokasi (sheet TITIK).
  let GUDANG = ['SOG19', 'SOG27A', 'SOG38', 'SOG39'], NAMA_DP = { SOG19: 'DC BANDUNG SELATAN', SOG27A: 'PENGALENGAN CIPINANG', SOG38: 'WARNASARI', SOG39: 'WARGALUYU' };
  const BATAS_SELISIH = 30; // menit, jam foto dibanding jam kirim
  const BATAS_LOKASI = 300; // meter dari titik gudang
  const BATAS_JAM = 3;      // menit, selisih jam HP dengan jam internet
  const BATAS_JARAK = 30;   // menit, jarak dua rit supir yang sama
  const JAM_GANTI = 6;      // hari kerja mulai jam 06.00. Trip jam 00.00 sampai 05.59 ikut hari sebelumnya. Samakan dengan Kode.gs
  const KURANG_ISI = 0.5;   // mobil terisi di bawah ini perlu dicek
  const feeRit = ke => (ke <= 2 ? 0 : ke === 3 ? 15000 : 20000);

  // ---------- Tanggal ----------
  // Jam dan tanggal selalu WIB, apa pun zona waktu di HP. Caranya: geser 7 jam, lalu dibaca sebagai UTC.
  const wib = d => new Date(new Date(d).getTime() + 7 * 3600000);
  const tulisTanggal = x => `${x.getUTCFullYear()}-${dua(x.getUTCMonth() + 1)}-${dua(x.getUTCDate())}`;
  const hari = d => tulisTanggal(wib(d)), hariKerja = d => tulisTanggal(new Date(wib(d).getTime() - JAM_GANTI * 3600000));
  const jam = d => { const x = wib(d); return `${dua(x.getUTCHours())}.${dua(x.getUTCMinutes())}`; };
  const dariHari = h => { const [y, m, d] = h.split('-').map(Number); return new Date(y, m - 1, d); };
  const tulisHari = h => dariHari(h).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  // Periode 16 sampai 15. Kuncinya tanggal awal periode.
  const periode = h => { const [y, m, d] = h.split('-').map(Number); return tulisTanggal(new Date(Date.UTC(y, m - 1 - (d < 16 ? 1 : 0), 16))); };
  const akhirPeriode = p => { const [y, m] = p.split('-').map(Number); return tulisTanggal(new Date(Date.UTC(y, m, 15))); };

  let titik = {}; // titik tiap gudang: { SOG19: { lat, lng } }

  // ---------- Penyimpanan ----------
  // Sambungan dibuka lagi kalau terputus. Di iPhone ini biasa terjadi setelah aplikasi lama di latar belakang.
  // Menambah tempat simpan baru: naikkan VERSI_DATA dan tambah barisnya di bawah. Data lama tidak disentuh.
  const VERSI_DATA = 5;
  let sambungan = null;
  const buka = () => sambungan || (sambungan = new Promise((ok, gagal) => {
    const r = indexedDB.open('trip-uji-coba', VERSI_DATA);
    r.onupgradeneeded = () => {
      const ada = r.result.objectStoreNames, buat = (nama, opsi) => { if (!ada.contains(nama)) r.result.createObjectStore(nama, opsi); };
      buat('trip', { keyPath: 'id' });
      buat('foto');
      buat('antre', { keyPath: 'id' });   // trip yang belum terkirim
      buat('muatan', { keyPath: 'id' });  // qty tim per mobil per hari
      buat('tim', { keyPath: 'plat' });   // tim data contoh
      buat('salinan', { keyPath: 'id' }); // salinan harian otomatis
    };
    r.onblocked = () => gagal(new Error('blocked'));
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); sambungan = null; }; d.onclose = () => { sambungan = null; }; ok(d); };
    r.onerror = () => gagal(r.error);
  }).catch(e => { sambungan = null; throw e; }));
  const jalan = async (mode, fn, ulang = false) => {
    const db = await buka();
    try {
      return await new Promise((ok, gagal) => {
        const t = db.transaction(['trip', 'foto', 'antre', 'muatan', 'tim', 'salinan'], mode);
        const r = fn(...['trip', 'foto', 'antre', 'muatan', 'tim', 'salinan'].map(n => t.objectStore(n)));
        t.oncomplete = () => ok(r && r.result);
        t.onerror = t.onabort = () => gagal(t.error || new Error('batal'));
      });
    } catch (e) { // transaksi yang gagal tidak meninggalkan apa-apa, jadi aman dicoba sekali lagi
      if (ulang || !['InvalidStateError', 'UnknownError', 'AbortError'].includes(e && e.name)) throw e;
      if (sambungan) { sambungan = null; try { db.close(); } catch {} }
      return jalan(mode, fn, true);
    }
  };
  const lokal = {
    semua: async () => (await jalan('readonly', trip => trip.getAll())).map(t => ({ ...t, hari: hariKerja(t.waktu) })), // tanggal selalu dihitung dari jam foto
    foto: id => jalan('readonly', (_, foto) => foto.get(id)),
    tambah: (t, f) => jalan('readwrite', (trip, foto) => { trip.add(t); foto.add(f, t.id); }),
    ubah: t => jalan('readwrite', trip => { trip.get(t.id).onsuccess = e => { if (e.target.result) trip.put(t); }; }),
    betulkan: (t, isi) => lokal.ubah({ ...t, ...isi, jarak: t.lokasi && titik[isi.gudang] ? Math.round(jarakMeter(t.lokasi, titik[isi.gudang])) : null }),
    hapus: id => jalan('readwrite', (trip, foto) => { trip.delete(id); foto.delete(id); }),
    hapusSemua: () => jalan('readwrite', (trip, foto, _, muatan, tim) => { trip.clear(); foto.clear(); muatan.clear(); TIMLOKAL.filter(x => x.contoh).forEach(x => tim.delete(x.plat)); }),
  };

  // ---------- Server ----------
  // Trip dan qty masuk antrean di HP dulu, baru dikirim. Jadi tidak hilang walaupun sinyal putus atau aplikasi ditutup.
  const SRV = window.SRV || null, SERVER = !!SRV;
  const keTeks = blob => new Promise((ok, gagal) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = gagal; f.readAsDataURL(blob); });
  const antrean = async () => jalan('readonly', (a, b, antre) => antre.getAll());
  const nantiLagi = e => e.jaringan || e.kode; // sinyal putus, server ramai, server bermasalah, atau PIN habis: coba lagi nanti
  const perintahBaru = async (aksi, isi) => { // perintah yang belum ada di Kode.gs versi lama
    try { return await SRV.panggil(aksi, isi); }
    catch (e) { throw e && e.pesan === 'Perintah tidak dikenal.' ? { pesan: 'Kode.gs di Google Sheets masih versi lama. Perbarui dulu, lalu coba lagi.' } : e; }
  };
  let mengirim = null, kirimLagi = false;
  const kuras = () => {
    if (mengirim) { kirimLagi = true; return mengirim; } // ada yang baru masuk selagi mengirim: ulangi sesudahnya
    return mengirim = (async () => {
      do {
        kirimLagi = false; const isi = await antrean();
        for (const x of isi.filter(y => y.trip && !y.gagal)) {
          try { await SRV.panggil('tambah', { trip: x.trip, foto: await keTeks(x.foto) }); await jalan('readwrite', (a, b, antre) => { antre.delete(x.id); }); }
          catch (e) { if (nantiLagi(e)) return; await jalan('readwrite', (a, b, antre) => { antre.put({ ...x, gagal: e.pesan || 'Ditolak server.' }); }); }
        }
        const qty = isi.filter(y => y.baris).slice(0, 300);
        if (qty.length && SRV.terbuka()) {
          let ditolak = '';
          try { await SRV.panggil('muatan', { baris: qty.map(x => x.baris) }); }
          catch (e) { // satu baris yang salah jangan menahan yang lain: kirim satu per satu
            if (nantiLagi(e)) throw e;
            for (const x of qty) try { await SRV.panggil('muatan', { baris: [x.baris] }); } catch (y) { if (nantiLagi(y)) throw y; ditolak = `Qty ${x.baris.nama} ditolak: ${y.pesan}`; }
          }
          // Yang diketik ulang selagi dikirim tetap di antrean, karena capnya sudah berbeda.
          await jalan('readwrite', (a, b, antre) => { qty.forEach(x => { antre.get(x.id).onsuccess = e => { if (e.target.result && e.target.result.cap === x.cap) antre.delete(x.id); }; }); });
          if (ditolak) throw { pesan: ditolak };
        }
      } while (kirimLagi);
    })().finally(() => { mengirim = null; });
  };

  // Tanpa PIN: hanya trip hari ini dan daftar plat, disimpan di HP supaya foto rit tetap bisa saat tidak ada sinyal.
  // Dengan PIN: semua data dua periode terakhir, hanya di memori. Hilang saat aplikasi ditutup atau dikunci.
  let publik = { versi: '', trip: [], mobil: [], nama: [], titik: {} }, penuh = null, qtyServer = [];
  if (SERVER) try { publik = JSON.parse(localStorage.getItem('data-awal')) || publik; titik = publik.titik; } catch {}
  const pakaiServer = r => { titik = r.titik; if (r.gudang && r.gudang.length) aturGudang(r.gudang); if ($('tts').offsetParent) tulisTitik(); };
  const tarik = async () => {
    if (!SRV.terbuka()) {
      penuh = null; const r = await SRV.panggil('awal', { versi: publik.versi }); if (r.sama) return;
      publik = r; pakaiServer(r); try { localStorage.setItem('data-awal', JSON.stringify(r)); } catch {}
      return;
    }
    for (let i = 0; i < 4; i++) { // kalau ada yang baru terkirim selagi mengunduh, hasil unduhan mungkin belum memuatnya
      const p = SRV.cap, r = await SRV.panggil('semua', { versi: penuh ? penuh.versi : '' });
      if (!SRV.terbuka()) return;
      if (p !== SRV.cap) continue;
      if (!r.sama) { penuh = r; pakaiServer(r); SRV.terima(r.kendaraan); }
      return;
    }
  };
  const server = {
    pesan: '',
    semua: async () => {
      let galat = null; try { await tarik(); } catch (e) { galat = e; }
      const dasar = SRV.terbuka() ? (penuh ? penuh.trip : []) : publik.trip.filter(t => t.hari === hariKerja(new Date())), ada = new Set(dasar.map(t => t.id)), antre = await antrean();
      const tunggu = antre.filter(x => x.trip && !ada.has(x.id)).map(x => ({ ...x.trip, status: x.gagal ? 'gagal' : 'antre', alasan: x.gagal || '' })), n = antre.filter(x => x.baris || (x.trip && !x.gagal)).length;
      server.pesan = (galat ? galat.pesan + (penuh || publik.versi ? ' Yang tampil data terakhir.' : '') : '') + (n ? ` ${n} data belum terkirim${antre.some(x => x.baris) && !SRV.terbuka() ? ', masukkan PIN untuk mengirim qty' : ''}.` : '');
      return [...dasar, ...tunggu];
    },
    tambah: async (t, f) => { await jalan('readwrite', (a, b, antre) => { antre.add({ id: t.id, trip: t, foto: f }); }); await kuras().catch(() => {}); },
    foto: async (id, besar) => {
      const x = await jalan('readonly', (a, b, antre) => antre.get(id)); if (x) return x.foto;
      const r = await SRV.panggil('foto', { id, besar }); return new Blob([Uint8Array.from(atob(r.foto), c => c.charCodeAt(0))], { type: 'image/jpeg' });
    },
    ubah: t => SRV.panggil('putuskan', { id: t.id, status: t.status, alasan: t.alasan }),
    hapus: id => perintahBaru('hapus', { id }),
    betulkan: (t, { gudang, supir, plat }) => perintahBaru('betulkan', { id: t.id, gudang, supir, plat }),
  };
  const data = SERVER ? server : lokal;

  // ---------- Hitungan ----------
  let TRIP = [];
  // Nomor rit per supir per hari, urut jam foto. Yang ditolak tidak dihitung.
  const nomorRit = daftar => {
    const no = {}, hitung = {};
    [...daftar].filter(t => t.status !== 'tolak' && t.status !== 'gagal').sort((a, b) => a.waktu - b.waktu).forEach(t => {
      const k = t.supir + '|' + t.hari;
      no[t.id] = hitung[k] = (hitung[k] || 0) + 1;
    });
    return no;
  };
  const tanda = t => {
    const h = [], menit = Math.round((t.kirim - t.waktu) / 60000);
    if (menit > BATAS_SELISIH) h.push(`Dikirim ${angka(menit)} menit setelah jam foto`);
    const lalu = TRIP.filter(x => x.id !== t.id && x.supir === t.supir && x.status !== 'tolak' && x.waktu <= t.waktu && (x.waktu < t.waktu || x.kirim < t.kirim))
      .sort((a, b) => b.waktu - a.waktu)[0];
    if (lalu) {
      const jarak = Math.round((t.waktu - lalu.waktu) / 60000);
      if (jarak < BATAS_JARAK) h.push(`Hanya ${jarak} menit dari rit sebelumnya`);
    }
    if (!t.lokasi) h.push('Lokasi tidak terbaca');
    else if (t.jarak > BATAS_LOKASI) h.push(`Difoto ${tulisJarak(t.jarak)} dari ${t.gudang}`);
    if (t.jamHp) h.push('Tidak ada internet saat foto, jadi memakai jam HP');
    if (Math.abs(t.bedaJam || 0) > BATAS_JAM) h.push(`Jam HP beda ${angka(Math.abs(t.bedaJam))} menit, yang dipakai jam internet`);
    return h;
  };
  // ---------- Lokasi ----------
  const tulisJarak = m => (m < 1000 ? angka(Math.round(m)) + ' m' : angka(Math.round(m / 100) / 10) + ' km');
  const jarakMeter = (a, b) => {
    const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
    return Math.sqrt(x * x + y * y) * 6371000;
  };
  if (!SERVER) try { titik = JSON.parse(localStorage.getItem('trip-titik')) || {}; } catch {}
  const dariPosisi = p => ({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) });

  // ---------- Jam internet ----------
  // Jam HP bisa diubah, jadi jam diambil dari server lewat header Date.
  let beda = null; // milidetik, null artinya belum dapat jam internet
  const ambilJam = async () => {
    try {
      const a = Date.now(), r = await fetch('trip.js?jam=' + a, { method: 'HEAD', cache: 'no-store' }), b = Date.now();
      const s = Date.parse(r.headers.get('Date'));
      beda = r.ok && s ? s + 500 - (a + b) / 2 : null;
    } catch { beda = null; }
  };
  const sekarang = () => new Date(Date.now() + (beda || 0));

  // ---------- Kamera ----------
  let aliran = null, pantau = null, posisi = null, detik = null, mulai = 0, tolakLokasi = false;
  const barisCap = (w, l) => {
    const b = [`${jam(w)}.${dua(w.getSeconds())}`, w.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })];
    if (!l) return [...b, 'Lokasi tidak terbaca'];
    const dekat = Object.entries(titik).map(([g, t]) => [g, jarakMeter(l, t)]).sort((x, y) => x[1] - y[1])[0];
    if (dekat) b.push(`${tulisJarak(dekat[1])} dari ${dekat[0]}`);
    return [...b, `${l.lat.toFixed(6)}, ${l.lng.toFixed(6)} (akurasi ${angka(l.akurasi)} m)`];
  };
  const tutupKamera = () => {
    if (aliran) aliran.getTracks().forEach(t => t.stop());
    if (pantau !== null) navigator.geolocation.clearWatch(pantau);
    clearInterval(detik); aliran = pantau = null; $('kv2').srcObject = null; $('kam').hidden = true; $('kb1').hidden = false;
  };
  const tulisCap = () => { $('kc').textContent = barisCap(sekarang(), posisi).join('\n').replace('Lokasi tidak terbaca', tolakLokasi ? 'Lokasi tidak diizinkan' : 'Mencari lokasi…'); };
  let membuka = false;
  const bukaKamera = async () => {
    if (aliran || membuka) return;
    kabar('Membuka kamera…'); membuka = true;
    try { aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
    catch (e) { aliran = null; return kabar(e && e.name === 'NotAllowedError' && !/policy/i.test(e.message) ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, lalu coba lagi.' : 'Kamera tidak bisa dibuka di sini. Pakai aplikasi yang terpasang di HP.', 1); }
    finally { membuka = false; }
    if (!$('l-isi').offsetParent) { kabar(''); return tutupKamera(); } // menu sudah dipindah selagi kamera menyala
    kabar(''); posisi = null; tolakLokasi = false; mulai = Date.now();
    $('kv2').srcObject = aliran; $('kam').hidden = false; $('kb1').hidden = true;
    $('kv2').play().catch(() => {});
    ambilJam();
    if (navigator.geolocation) pantau = navigator.geolocation.watchPosition(p => { const l = dariPosisi(p); if (!posisi || l.akurasi <= posisi.akurasi) posisi = l; }, e => { if (e.code === 1) tolakLokasi = true; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    else tolakLokasi = true;
    tulisCap(); detik = setInterval(tulisCap, 500);
  };
  const jepret = async () => {
    const v = $('kv2');
    if (!v.videoWidth) return kabar('Kamera belum siap. Coba lagi.', 1);
    if (!posisi && !tolakLokasi && Date.now() - mulai < 10000) return kabar('Tunggu sebentar, lokasi sedang dicari.', 1);
    const w = sekarang(), s = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    x.drawImage(v, 0, 0, c.width, c.height);
    const b = barisCap(w, posisi), k = Math.max(15, Math.min(c.width / 28, c.height / 20)), tinggi = k * (2.6 + (b.length - 1) * 1.35);
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, c.height - tinggi, c.width, tinggi);
    x.fillStyle = '#fff'; let y = c.height - tinggi + k * 1.9;
    b.forEach((t, i) => { x.font = `${i ? 400 : 700} ${i ? k : k * 1.8}px system-ui, sans-serif`; x.fillText(t, k * 0.8, y, c.width - k * 1.6); y += k * 1.35; });
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.75));
    if (!blob) return kabar('Foto gagal diambil. Coba lagi.', 1);
    fotoBaru = { blob, waktu: w.getTime(), lokasi: posisi, jamHp: beda === null, bedaJam: beda === null ? 0 : Math.round(beda / 60000) };
    tutupKamera(); kabar('');
    if ($('tv').src) URL.revokeObjectURL($('tv').src);
    $('tv').src = URL.createObjectURL(blob); $('tv').hidden = false; $('kb1').textContent = 'Foto ulang'; tandaFoto(); $('tsv').scrollIntoView({ block: 'center' });
  };

  // ---------- Layar: Isi ----------
  let batasCek = 30, layar = 'isi', saring = 'cek', fotoBaru = null, sibuk = false;
  const kabar = (teks, salah) => { $('tk').textContent = $('kk').textContent = teks; // di HP kamera menutup layar, jadi pesannya juga ada di kamera
    $('tk').style.color = salah ? 'var(--red)' : ''; };

  // Semua pilihan mulai dari kosong, supaya tidak ada yang tersimpan karena lupa mengganti.
  // Dipanggil setiap daftar gudang berubah. Pilihan yang sedang dipakai dipertahankan.
  const gambarOpsi = () => [['tg', 'Pilih gudang'], ['u-gd', 'Pilih gudang'], ['u-gf', 'Semua gudang'], ['r-gd', 'Semua gudang']].forEach(([i, awal]) => {
    const e = $(i), kini = e.value; e.innerHTML = `<option value="">${awal}</option>` + GUDANG.map(g => `<option>${aman(g)}</option>`).join(''); e.value = GUDANG.includes(kini) ? kini : '';
  });
  const aturGudang = d => {
    const kode = d.map(g => g.kode).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
    NAMA_DP = Object.fromEntries(d.map(g => [g.kode, g.nama]));
    if (kode.join() !== GUDANG.join()) { GUDANG = kode; gambarOpsi(); }
  };
  const daftarGudang = () => GUDANG.map(g => ({ kode: g, nama: NAMA_DP[g] || '' }));
  gambarOpsi();
  try { const d = SERVER ? publik.gudang : JSON.parse(localStorage.getItem('trip-gudang')); if (d && d.length) aturGudang(d); } catch {}
  try { ['trip-draf', 'muatan-gudang'].forEach(k => localStorage.removeItem(k)); } catch {}
  const tandai = i => { ['tg', 'tn', 'ts'].forEach(x => $(x).classList.toggle('salah', x === i)); if (i) $(i).focus(); };
  // Mobil milik gudang yang dipilih ada di atas. Mobil gudang lain tetap bisa dipilih, siapa tahu dibantu gudang sebelah.
  const gambarPlat = () => {
    const g = $('tg').value, kini = $('tn').value, mobil = TIM.filter(x => !x.tanpaMobil), opsi = d => d.map(x => `<option value="${aman(x.plat)}">${aman(x.plat)}${x.gudang && x.gudang !== g ? ` (${aman(x.gudang)})` : ''}</option>`).join('');
    const sini = mobil.filter(x => x.gudang === g), lain = mobil.filter(x => x.gudang !== g), awal = g && !mobil.length ? 'Belum ada mobil' : 'Pilih plat';
    const isi = `<option value="">${awal}</option>` + (g ? opsi(sini) + (lain.length ? `<optgroup label="Mobil gudang lain">${opsi(lain)}</optgroup>` : '') : '');
    if (gambarPlat.isi === isi) return; // jangan digambar ulang kalau sama, supaya daftar yang sedang dibuka tidak tertutup
    $('tn').innerHTML = gambarPlat.isi = isi; $('tn').disabled = !g; $('tn').value = mobil.some(x => x.plat === kini) && g ? kini : '';
  };
  $('tg').addEventListener('change', gambarPlat);
  ['tg', 'ts', 'tn'].forEach(i => $(i).addEventListener('input', () => { kabar(''); tandai(''); }));

  const tandaFoto = () => { $('kb1').classList.toggle('pri', !fotoBaru); $('tsv').classList.toggle('pri', !!fotoBaru); }; // tombol merah = langkah berikutnya
  $('kb1').onclick = bukaKamera;
  $('kb2').onclick = jepret;
  $('kb3').onclick = () => { tutupKamera(); kabar(''); };
  addEventListener('hashchange', tutupKamera);
  document.addEventListener('visibilitychange', () => { if (document.hidden) tutupKamera(); });

  $('tsv').onclick = async () => {
    if (sibuk) return;
    const supir = $('ts').value.trim().replace(/\s+/g, ' ').toUpperCase();
    const m = $('tn').value.match(/^([A-Z]{1,2}) (\d{1,4})(?: ([A-Z]{1,3}))?$/), kurang = (i, x) => { tandai(i); kabar(x, 1); };
    if (!$('tg').value) return kurang('tg', 'Pilih gudang dulu.');
    if (!m) return kurang('tn', 'Pilih plat mobil dulu.');
    if (!supir) return kurang('ts', 'Isi nama supir.');
    const nomor = m.slice(1).filter(Boolean).join(' '), resmi = TIM.filter(x => x.resmi);
    if (resmi.length) { // plat dan supir harus sama persis dengan Database, supaya rekap dan fee tidak terpecah
      if (!TIM.some(x => x.plat === nomor)) return kabar(`${nomor} tidak ada di Database. Pilih dari daftar, atau tambahkan dulu di menu Database.`, 1);
      if (!TIM.some(x => [...x.akun, ...(x.resign || []).filter(o => o.tanggal >= hariKerja(fotoBaru ? fotoBaru.waktu : new Date()))]  .some(a => a.nama === supir)) && !(SERVER && !SRV.terbuka() && publik.nama.includes(supir))) return kurang('ts', `${supir} tidak ada di Database. Pilih dari saran nama, atau tambahkan dulu di menu Database.`);
    }
    if (!fotoBaru) return kabar('Ambil foto mobil dulu.', 1);
    const waktu = new Date(fotoBaru.waktu), kirim = sekarang(), { lokasi, jamHp, bedaJam } = fotoBaru, g = $('tg').value;
    const jarak = lokasi && titik[g] ? Math.round(jarakMeter(lokasi, titik[g])) : null;
    sibuk = true; kabar('Menyimpan…');
    try {
      const id = kirim.getTime() + '-' + Math.random().toString(36).slice(2, 9).padEnd(4, '0');
      await data.tambah({ id, gudang: g, supir, plat: m.slice(1).filter(Boolean).join(' '), waktu: waktu.getTime(), kirim: kirim.getTime(), hari: hariKerja(waktu), lokasi, jarak, jamHp, bedaJam, status: 'cek', alasan: '' }, fotoBaru.blob);
      ['ts', 'tn', 'tg'].forEach(i => { $(i).value = ''; }); gambarPlat();
      $('kb1').textContent = 'Buka kamera';
      fotoBaru = null; $('tv').hidden = true; tandaFoto();
      await muat();
      const hasil = TRIP.find(t => t.id === id) || {};
      kabar(hasil.status === 'antre' ? 'Tersimpan di HP. Dikirim otomatis saat tersambung.' : hasil.status === 'gagal' ? 'Ditolak server: ' + hasil.alasan : 'Trip ' + supir + ' tersimpan. Menunggu dicek.', hasil.status === 'gagal');
    } catch { kabar('Gagal menyimpan. Penyimpanan perangkat tidak bisa dipakai atau penuh.', 1); }
    sibuk = false;
  };

  const STATUS = { cek: 'Belum dicek', sah: 'Sah', tolak: 'Ditolak', antre: 'Belum terkirim', gagal: 'Gagal' };
  const isiSaran = () => { const h = hariKerja(new Date());
    $('dls').innerHTML = ([...new Set([...TRIP.map(t => t.supir), ...TIM.map(namaSupir).filter(Boolean), ...TIM.flatMap(x => (x.resign || []).filter(o => o.peran === 'supir' && o.tanggal >= h).map(o => o.nama))])]).slice().sort().map(s => `<option value="${aman(s)}">`).join('');
  };
  const gambarIsi = () => {
    gambarPlat();
    const h = hariKerja(new Date()), no = nomorRit(TRIP), d = TRIP.filter(t => t.hari === h || t.status === 'antre' || t.status === 'gagal').sort( // yang belum masuk tetap tampil walau sudah ganti hari
      (a, b) => b.waktu - a.waktu);
    $('td').innerHTML = d.length ? d.map(t => `<li><b>${jam(new Date(t.waktu))}</b><span>${aman(t.supir)}<small>${aman(t.plat)}, ${t.gudang}${t.hari === h ? '' : ', ' + tulisHari(t.hari)}</small></span><span class="kn">${no[t.id] ? 'Rit ' + no[t.id] : '–'}<small class="st st-${t.status}">${STATUS[t.status]}</small></span>${t.status === 'gagal' || t.status === 'tolak' ? `<p class="tnd">${aman(t.alasan)}${t.status === 'gagal' ? ` <button type="button" data-ulang="${t.id}">Kirim ulang</button> <button type="button" data-buang="${t.id}">Hapus dari HP</button>` : ''}</p>` : ''}</li>`).join('') : '<li class="mut">Belum ada trip hari ini.</li>';
    isiSaran();
  };

  $('td').onclick = async e => {
    const ulang = e.target.dataset.ulang, id = e.target.dataset.buang;
    if (ulang) { // penyebabnya mungkin sudah dibetulkan di Database
      e.target.disabled = true;
      await jalan('readwrite', (a, b, antre) => { antre.get(ulang).onsuccess = r => { const x = r.target.result; if (x) { delete x.gagal; antre.put(x); } }; });
      await kuras().catch(() => {}); return muat();
    }
    if (!id) return;
    if (!e.target.dataset.yakin) { e.target.dataset.yakin = 1; e.target.textContent = 'Ya, hapus fotonya'; return; } // fotonya hanya ada di HP ini
    await jalan('readwrite', (a, b, antre) => { antre.delete(id); }); muat();
  };

  // ---------- Layar: Cek ----------
  const alamat = {}; // alamat foto dibuat sekali saja per trip
  const pasangFoto = async (img, id, besar = false) => {
    const k = id + (besar && SERVER ? '|besar' : '');
    if (!alamat[k]) { const b = await data.foto(id, besar); if (!b) return; alamat[k] = URL.createObjectURL(b); }
    img.src = alamat[k];
  };
  const gambarCek = () => {
    const no = nomorRit(TRIP), n = TRIP.filter(t => t.status === 'cek').length;
    const cocok = t => (saring === 'cek' ? t.status === 'cek' : t.status === 'sah' || t.status === 'tolak');
    $('c0').textContent = `Belum dicek (${n})`; $('c0').setAttribute('aria-pressed', saring === 'cek'); $('c1').setAttribute('aria-pressed', saring !== 'cek');
    const d = TRIP.filter(cocok).sort((a, b) => (saring === 'cek' ? (tanda(b).length > 0) - (tanda(a).length > 0) || a.waktu - b.waktu : b.waktu - a.waktu)), lebih = d.length - batasCek; d.splice(batasCek);
    $('tc').innerHTML = d.length ? d.map(t => `<article data-id="${t.id}"><button type="button" class="ft" data-a="foto" aria-label="Perbesar foto"><img alt="Foto timemark ${aman(t.supir)}"></button><div><b>${aman(t.supir)}</b>${no[t.id] ? ', rit ' + no[t.id] : ''}<br>${aman(t.plat)}, ${t.gudang}<br><span class="mut">${tulisHari(t.hari)}, jam foto ${jam(new Date(t.waktu))}${hari(new Date(t.waktu)) === t.hari ? '' : ` (${tulisHari(hari(new Date(t.waktu)))})`}, dikirim ${jam(new Date(t.kirim))}${t.lokasi ? `, <a href="https://www.google.com/maps?q=${Number(t.lokasi.lat)},${Number(t.lokasi.lng)}" target="_blank" rel="noopener">${t.jarak === null ? 'lihat lokasi' : tulisJarak(t.jarak) + ' dari ' + t.gudang}</a>` : ''}</span><br>Tanda: ${tanda(t).length ? `<span class="tnd">${tanda(t).join('; ')}</span>` : '<span class="mut">Tidak ada</span>'}${t.status === 'tolak' ? `<p class="mut">Ditolak: ${aman(t.alasan)}</p>` : ''}
<div class="act">${t.status === 'cek' ? '<button type="button" data-a="sah" class="ya">Sah</button><button type="button" data-a="tolak">Tolak</button>' : `<span class="st st-${t.status}">${STATUS[t.status]}</span><button type="button" data-a="ulang">Cek ulang</button>`}</div><div class="als" hidden><label for="al-${t.id}">Alasan ditolak</label><input autocomplete="off" id="al-${t.id}" maxlength="80"><div class="act"><button type="button" data-a="yakin">Simpan penolakan</button><button type="button" data-a="batal">Batal</button></div></div><div class="hpg"><button type="button" class="hpt" data-a="ubah">Ubah data</button><button type="button" class="hpt" data-a="hapus">Hapus trip</button></div><div class="ubt" hidden></div><div class="hps" hidden><p class="mut">Trip dan fotonya dihapus. Jumlah rit dan fee ikut berubah.</p><div class="act"><button type="button" data-a="hapusya" class="pri">Ya, hapus</button><button type="button" data-a="hapusbatal">Batal</button></div></div></div></article>`).join('') : `<p class="mut">${saring === 'cek' ? (TRIP.some(x => x.status === 'sah' || x.status === 'tolak') ? 'Semua trip sudah dicek.' : 'Belum ada trip.') : 'Belum ada yang dicek.'}</p>`;
    $('tl').hidden = lebih <= 0; $('tl').textContent = `Tampilkan ${Math.min(30, lebih)} lagi`;
    // Foto diambil tiga sekaligus supaya server tidak kebanjiran.
    const sisa = [...$('tc').querySelectorAll('article')], ambil = async () => { for (let a; (a = sisa.shift());) if (a.isConnected) await pasangFoto(a.querySelector('img'), a.dataset.id).catch(() => {}); };
    ambil(); ambil(); ambil();
  };
  $('tc').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const art = b.closest('article'), t = TRIP.find(x => x.id === art.dataset.id), als = art.querySelector('.als'), aksi = b.dataset.a;
    if (aksi === 'foto') { if (art.classList.toggle('besar') && SERVER) pasangFoto(art.querySelector('img'), t.id, true).catch(() => {}); return; }
    const hps = art.querySelector('.hps'), hpg = art.querySelector('.hpg'), ubt = art.querySelector('.ubt');
    if (aksi === 'hapus' || aksi === 'hapusbatal') { hps.hidden = aksi !== 'hapus'; hpg.hidden = aksi === 'hapus'; return; }
    if (aksi === 'ubah') {
      const opsi = (d, kini) => d.map(([v, teks]) => `<option value="${aman(v)}"${v === kini ? ' selected' : ''}>${aman(teks)}</option>`).join(''), mobil = TIM.filter(x => !x.tanpaMobil).map(x => [x.plat, x.plat + (x.gudang ? ` (${x.gudang})` : '')]);
      if (!mobil.some(x => x[0] === t.plat)) mobil.unshift([t.plat, t.plat]);
      isiSaran();
      ubt.innerHTML = `<div><label for="ug-${t.id}">Gudang</label><select autocomplete="off" id="ug-${t.id}">${opsi((GUDANG.includes(t.gudang) ? GUDANG : [t.gudang, ...GUDANG]).map(g => [g, g]), t.gudang)}</select></div><div><label for="up-${t.id}">Plat mobil</label><select autocomplete="off" id="up-${t.id}">${opsi(mobil, t.plat)}</select></div><div><label for="us-${t.id}">Nama supir</label><input autocomplete="off" autocapitalize="characters" id="us-${t.id}" list="dls" maxlength="40" value="${aman(t.supir)}"></div><p class="mut">Foto dan jamnya tidak berubah.</p><p class="err" aria-live="polite"></p><div class="act"><button type="button" data-a="ubahya" class="pri">Simpan</button><button type="button" data-a="ubahbatal">Batal</button></div>`;
      ubt.hidden = false; hpg.hidden = true; return;
    }
    if (aksi === 'ubahbatal') { ubt.hidden = true; ubt.innerHTML = ''; hpg.hidden = false; return; }
    if (aksi === 'ubahya') {
      const [g, p] = ubt.querySelectorAll('select'), galat = x => { ubt.querySelector('.err').textContent = x; }, isi = { gudang: g.value, plat: p.value, supir: ubt.querySelector('input').value.trim().replace(/\s+/g, ' ').toUpperCase() };
      if (!isi.supir) return galat('Isi nama supir.');
      if (isi.supir !== t.supir && !TIM.some(x => [...x.akun, ...(x.resign || [])].some(a => a.nama === isi.supir))) return galat(`${isi.supir} tidak ada di Database.`);
      if (['gudang', 'plat', 'supir'].every(k => isi[k] === t[k])) return galat('Belum ada yang diubah.');
      b.disabled = true; galat('Menyimpan…');
      try { await data.betulkan(t, isi); ubt.hidden = true; await muat(true); } catch (x) { b.disabled = false; ubt.hidden = false; galat((x && x.pesan) || 'Gagal menyimpan. Coba lagi.'); }
      return;
    }
    if (aksi === 'hapusya') {
      b.disabled = true; $('tm').textContent = '';
      try { await data.hapus(t.id); await muat(true); } catch (x) { b.disabled = false; $('tm').textContent = (x && x.pesan) || 'Gagal menghapus. Coba lagi.'; }
      return;
    }
    if (aksi === 'tolak') { als.hidden = false; return als.querySelector('input').focus(); }
    if (aksi === 'batal') { als.hidden = true; return; }
    const alasan = als.querySelector('input').value.trim();
    if (aksi === 'yakin' && !alasan) return als.querySelector('input').focus();
    b.disabled = true;
    try { await data.ubah({ ...t, status: aksi === 'sah' ? 'sah' : aksi === 'yakin' ? 'tolak' : 'cek', alasan: aksi === 'yakin' ? alasan : '' }); $('tm').textContent = ''; als.hidden = true; await muat(true); }
    catch (x) { $('tm').textContent = (x && x.pesan) || 'Gagal menyimpan. Coba lagi.'; }
  };
  $('tl').onclick = () => { batasCek += 30; gambarCek(); };
  $('c0').onclick = () => { batasCek = 30; saring = 'cek'; gambarCek(); };
  $('c1').onclick = () => { batasCek = 30; saring = 'sudah'; gambarCek(); };

  // ---------- Layar: Rekap ----------
  // Satu baris = satu mobil dengan satu supir. Fee menempel di trip (nomor rit ke berapa), jadi tetap benar
  // walaupun supir memakai dua mobil atau mengantar ke dua gudang dalam sehari.
  const jumlah = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0);
  const rentang = () => { const h = $('r-tg').value, p = $('tp2').value; return $('r-md').value === 'h' ? { dari: h, sampai: h, teks: h ? tulisHari(h) : '' } : { dari: p, sampai: akhirPeriode(p), teks: `${tulisHari(p)} sampai ${tulisHari(akhirPeriode(p))}` }; };
  const susunRekap = (gudang, r = rentang()) => {
    const { dari, sampai } = r, dalam = h => h >= dari && h <= sampai, no = nomorRit(TRIP), baris = {};
    const ambil = (k, supir) => baris[k.plat + '|' + supir] = baris[k.plat + '|' + supir] || { gudang: k.gudang, tanpaMobil: k.tanpa, plat: k.plat, jenis: k.jenis, supir, harian: [], akun: [] };
    [...new Set([...TRIP, ...MUATAN].map(x => x.hari).filter(dalam))].sort().forEach(h => kartuHari(h).forEach(k => {
      const trip = TRIP.filter(x => x.plat === k.plat && x.hari === h && (x.status === 'sah' || x.status === 'cek')), nama = [...new Set(trip.map(x => x.supir))];
      if (!trip.length && !k.total) return;
      const utama = (k.akun.find(a => a.peran === 'supir' && a.qty !== null) || k.akun.find(a => a.peran === 'supir') || {}).nama || (k.tanpa ? TANPA : 'SUPIR BELUM DIISI');
      if (!nama.length) nama.push(utama);
      const pemilik = nama.includes(utama) ? utama : nama[0]; // qty mobil cukup dicatat sekali walaupun supirnya dua
      nama.forEach(supir => {
        const b = ambil(k, supir), punya = trip.filter(x => x.supir === supir), q = supir === pemilik;
        b.harian.push({ hari: h, qty: q ? k.total : 0, kap: k.kap, butuh: q ? k.butuh : null, jalan: q ? k.rit : 0, persen: q && k.rit && k.total ? k.total / (k.rit * k.kap) : null, status: k.tanpa ? 'Tanpa mobil' : q ? k.status || 'Qty belum diisi' : '', jelek: !k.tanpa && q && (k.jelek || !k.status), tanpa: !k.tanpa && q && k.total && !k.rit ? 1 : 0, rit: punya.length, fee: jumlah(punya, x => feeRit(no[x.id])), cek: punya.filter(x => x.status === 'cek').length });
        if (q) k.akun.filter(a => a.qty !== null).forEach(a => b.akun.push({ hari: h, ...a }));
      });
    }));
    TIM.filter(x => !Object.values(baris).some(b => b.plat === x.plat)).forEach(x => ambil(kartu(x.plat, sampai), (x.akun.find(a => a.peran === 'supir') || {}).nama || (x.tanpaMobil ? TANPA : 'SUPIR BELUM DIISI')));
    const semua = Object.values(baris).filter(b => !gudang || (b.gudang || 'Lainnya') === gudang).map(b => {
      const isi = b.harian.filter(x => x.persen !== null), muat = jumlah(isi, x => x.jalan * x.kap), jelek = b.harian.filter(x => x.jelek);
      const ket = !b.harian.length ? 'Belum ada data' : b.tanpaMobil ? 'Tanpa mobil' : !jelek.length ? 'Sesuai' : dari === sampai ? jelek[0].status : `${jelek.length} dari ${b.harian.length} hari perlu dicek`;
      return { ...b, qty: jumlah(b.harian, x => x.qty), rit: jumlah(b.harian, x => x.rit), fee: jumlah(b.harian, x => x.fee), cek: jumlah(b.harian, x => x.cek), tanpa: jumlah(b.harian, x => x.tanpa), persen: muat ? jumlah(isi, x => x.qty) / muat : null, ket, jelek: !b.harian.length || jelek.length > 0 };
    });
    return [...GUDANG, 'Lainnya'].map(g => { const d = semua.filter(b => (GUDANG.includes(b.gudang) ? b.gudang : 'Lainnya') === g).sort((a, b) => urutPlat(a.plat, b.plat)); return { nama: g, baris: d, qty: jumlah(d, x => x.qty), rit: jumlah(d, x => x.rit), fee: jumlah(d, x => x.fee), cek: jumlah(d, x => x.cek), tanpa: jumlah(d, x => x.tanpa) }; }).filter(g => g.baris.length);
  };
  const catatanRekap = r => {
    const cek = jumlah(r, g => g.cek), tanpa = jumlah(r, g => g.tanpa);
    return [cek ? `${cek} trip belum dicek, fee masih bisa berubah.` : '', tanpa ? `${tanpa} muatan sudah ada qty, tapi tripnya belum dicatat.` : ''].filter(Boolean);
  };
  const tulisPersen = p => (p === null ? '–' : bulatPersen(p));

  const gambarRekap = () => {
    const lama = $('tp2').value, kini = periode(hariKerja(new Date())), semua = [...new Set([kini, ...[...TRIP, ...MUATAN].map(t => periode(t.hari))])].sort().reverse(), harian = $('r-md').value === 'h';
    $('tp2').innerHTML = semua.map(p => `<option value="${p}">${tulisHari(p)} sampai ${tulisHari(akhirPeriode(p))}</option>`).join('');
    $('tp2').value = semua.includes(lama) ? lama : kini;
    $('r-wp').hidden = harian; $('r-wh').hidden = !harian;
    const r = susunRekap($('r-gd').value);
    $('r-q').textContent = angka(jumlah(r, g => g.qty)) + ' paket'; $('r-r').textContent = angka(jumlah(r, g => g.rit)) + ' rit'; $('r-f').textContent = rupiah(jumlah(r, g => g.fee));
    $('tw').innerHTML = catatanRekap(r).map(t => `<p class="tnd">${t}</p>`).join('');
    const buka = new Set([...$('tr').querySelectorAll('details[open]')].map(x => x.dataset.p));
    $('tr').innerHTML = r.map(g => `<h3>${g.nama}</h3><div class="grp">` + g.baris.map(b => {
      const orang = {}; b.akun.forEach(a => { const o = orang[a.nama] = orang[a.nama] || { ...a, qty: 0 }; o.qty += a.qty; });
      return `<details data-p="${aman(b.plat)}"${buka.has(b.plat) ? ' open' : ''}><summary><span style="text-align:left"><b>${b.tanpaMobil ? 'Team motor' : aman(b.plat)}</b><small>${b.tanpaMobil ? 'Tanpa mobil' : aman(b.supir)}</small></span>${b.harian.length ? `<span>${angka(b.qty)}<small>${b.tanpaMobil ? 'paket' : b.rit + ' rit'}</small></span><span>${b.tanpaMobil ? '–' : `${rupiah(b.fee)}<small>terisi ${tulisPersen(b.persen)}</small>`}</span>` : '<span></span><span class="mut">Belum ada data</span>'}</summary>${b.harian.length ? `<table>${b.harian.map(x => `<tr><td>${tulisHari(x.hari)}<br>${x.status ? `<span${x.jelek ? ' style="color:var(--red)"' : ''}>${x.status}</span>` : ''}</td><td>${angka(x.qty)} paket${b.tanpaMobil ? '' : `<br>${x.rit} rit`}</td><td>${b.tanpaMobil ? '' : `${rupiah(x.fee)}<br>terisi ${tulisPersen(x.persen)}`}</td></tr>`).join('')}</table>${b.akun.length ? `<p class="jd">Qty per akun</p><table>${Object.values(orang).map(o => `<tr><td>${aman(o.nama)}, ${o.peran}${o.akun ? ', ' + aman(o.akun) : ''}</td><td>${angka(o.qty)}</td></tr>`).join('')}</table>` : ''}` : '<p class="mut">Belum ada trip atau qty.</p>'}</details>`;
    }).join('') + `<div class="stt"><span>Total ${g.nama}</span><span>${angka(g.qty)} paket, ${g.rit} rit, ${rupiah(g.fee)}</span></div></div>`).join('') || '<p class="mut" style="margin-top:14px">Belum ada mobil di gudang ini.</p>';
  };
  const teksRekap = r => (r.length > 1 ? `*Rekap pickup semua DP*\n${rentang().teks}\n` : '') + r.map(g => (r.length > 1 ? `\n*${g.nama}*\n` : `*Rekap pickup ${g.nama}*\n${rentang().teks}\n\n`) + g.baris.map(b => `- ${b.tanpaMobil ? 'Team motor tanpa mobil' : b.plat + ', ' + b.supir}\n  ` + (b.harian.length && b.tanpaMobil ? angka(b.qty) + ' paket' : b.harian.length ? `${angka(b.qty)} paket, ${b.rit} rit${b.persen === null ? '' : ', terisi ' + tulisPersen(b.persen)}, fee ${rupiah(b.fee)}` : 'Belum ada data')).join('\n') + `\n*Total ${g.nama}: ${angka(g.qty)} paket, ${g.rit} rit, fee ${rupiah(g.fee)}*\n`).join('') + (r.length > 1 ? `\n*Total semua: ${angka(jumlah(r, g => g.qty))} paket, ${jumlah(r, g => g.rit)} rit, fee ${rupiah(jumlah(r, g => g.fee))}*\n` : '') + catatanRekap(r).map(t => '\nCatatan: ' + t).join('');
  // Report download. Satu blok = satu mobil dengan timnya, dikelompokkan per DP.
  // Warnanya sama dengan report harian lain: HARIAN merah, TOTAL PERIODE abu gelap, GRAND TOTAL di bawah.
  const tanggalReport = () => { // tanggal yang dipilih, atau tanggal terakhir yang ada datanya di periode itu
    const { dari, sampai } = rentang(); if (dari === sampai) return dari;
    const ada = [...TRIP.filter(x => x.status !== 'tolak'), ...MUATAN].map(x => x.hari).filter(h => h >= dari && h <= sampai).sort().pop(), kini = hariKerja(new Date());
    return ada || (kini >= dari && kini <= sampai ? kini : sampai);
  };
  const keterangan = k => (!k.rit && !k.total ? 'Belum ada data' : !k.total ? 'Qty belum diisi' : !k.rit ? 'Trip belum dicatat' : k.status === 'Melebihi kapasitas' ? 'Qty melebihi kapasitas'
    : k.rit > k.butuh ? `Kelebihan ${k.rit - k.butuh} rit` : k.status === 'Sesuai' ? 'Sesuai' : 'Mobil kurang terisi');
  const lembarLaporan = tgl => {
    const MERAH = 'C00000', GELAP = '3A3838', KREM = 'FFF2CC', ABU = 'D9D9D9', P = 'FFFFFF';
    const awal = periode(tgl), B = susunRekap('', { dari: awal, sampai: tgl }), tulisTgl = h => h.split('-').reverse().join('-');
    const panjang = (h, bulan = 'long') => dariHari(h).toLocaleDateString('id-ID', { day: 'numeric', month: bulan, year: 'numeric' }).toUpperCase();
    const nol = () => ({ qty: 0, rit: 0, fee: 0, bawa: 0, muat: 0 }), gabung = a => a.reduce((n, x) => Object.fromEntries(Object.keys(n).map(k => [k, n[k] + x[k]])), nol());
    const ukur = d => { const isi = d.filter(x => x.persen !== null); return { qty: jumlah(d, x => x.qty), rit: jumlah(d, x => x.rit), fee: jumlah(d, x => x.fee), bawa: jumlah(isi, x => x.qty), muat: jumlah(isi, x => x.jalan * x.kap) }; };
    const persen = u => (u.muat ? u.bawa / u.muat : null);
    const susunMobil = (dp, plat, baris) => {
      const k = kartu(plat, tgl), harian = baris.flatMap(b => b.harian), hariIni = harian.filter(x => x.hari === tgl), tim = {};
      const orang = (nama, peran, akun) => tim[nama] = tim[nama] || { nama, peran, akun: akun || '', h: null, p: null, fh: 0, fp: 0 };
      k.akun.forEach(a => orang(a.nama, a.peran, a.akun));
      baris.forEach(b => {
        b.akun.forEach(a => { const o = orang(a.nama, a.peran, a.akun); o.p = (o.p || 0) + a.qty; if (a.hari === tgl) o.h = (o.h || 0) + a.qty; });
        if (b.rit) { const o = orang(b.supir, 'supir'); o.peran = 'supir'; o.fp += b.fee; o.fh += jumlah(b.harian.filter(x => x.hari === tgl), x => x.fee); } // supir pengganti ikut tampil
      });
      if (k.tanpa || baris[0].tanpaMobil) { const m = Object.values(tim); return { dp, plat, tanpa: 1, tim: m.length ? m : [{ nama: 'Belum diisi', peran: 'motor', h: null, p: null, fh: 0, fp: 0, hampa: 1 }], h: ukur(hariIni), p: ukur(harian), ket: k.total ? 'Team motor\ntanpa mobil' : 'Belum ada data' }; }
      const semua = Object.values(tim), supir = semua.filter(o => o.peran === 'supir'), motor = semua.filter(o => o.peran !== 'supir'), kosong = peran => ({ nama: 'Belum diisi', peran, h: null, p: null, fh: 0, fp: 0, hampa: 1 });
      return { dp, plat, jenis: k.jenis || baris[0].jenis, tim: [...(supir.length ? supir : [kosong('supir')]), ...(motor.length ? motor : [kosong('motor')])], h: ukur(hariIni), p: ukur(harian), ket: keterangan(k) };
    };
    const grup = B.map(g => ({ dp: g.nama, mobil: [...new Set(g.baris.map(b => b.plat))].map(p => susunMobil(g.nama, p, g.baris.filter(b => b.plat === p))).sort((a, b) => (persen(b.p) ?? -1) - (persen(a.p) ?? -1) || urutPlat(a.plat, b.plat)) }));

    const l = window.buatLembar('REPORT', [38, 104, 218, 66, 82, 82, 64, 82, 98, 172, 82, 86, 64, 82, 104]), K = l.lebar.length, A = c => String.fromCharCode(64 + c);
    const kepala = bg => ({ bg, fg: P, tebal: 1 }), sel = { fg: '000000' }, tebal = { fg: '000000', tebal: 1 };
    const warna = p => (p === null ? {} : p > LEBIH_WAJAR ? { fg: '000000', bg: 'FFC000' } : { fg: P, bg: p < KURANG_ISI ? 'FF0000' : '00B050' });
    const isiPersen = (r, c, u, g, o) => { const p = persen(u); l.isi(r, c, p === null ? '-' : p, { ...g, ...warna(p), tebal: 1, fmt: p === null ? undefined : 'persen' }, o); };
    const jml = (c, a, z) => ({ f: `SUM(${A(c)}${a}:${A(c)}${z})` }), pilih = (c, daftar) => ({ f: daftar.length ? daftar.map(r => A(c) + r).join('+') : '0' });
    const blok = [[5, 'h'], [11, 'p']]; // kolom pertama HARIAN dan TOTAL PERIODE
    const judulBlok = r => { l.isi(r, 5, `HARIAN, ${panjang(tgl)}`, kepala(MERAH), { cs: 6 }); l.isi(r, 11, `TOTAL PERIODE, ${panjang(awal, 'short')} s/d ${panjang(tgl, 'short')}`, kepala(GELAP), { cs: 5 }); l.tinggi[r] = 26; };
    // Baris total: qty digabung dua kolom, supaya sejajar dengan tabel rincian.
    const barisTotal = (r, u, g, rumus) => blok.forEach(([c, x]) => {
      const gaya = g[x]; l.isi(r, c, u[x].qty, { ...gaya, fmt: 'angka' }, { cs: 2, ...rumus(c, c) }); l.isi(r, c + 2, u[x].rit, { ...gaya, fmt: 'angka' }, rumus(c + 2, c + 2));
      isiPersen(r, c + 3, u[x], gaya); l.isi(r, c + 4, u[x].fee, { ...gaya, fmt: 'rupiah' }, rumus(c + 4, c + 4));
    });
    const total = m => ({ h: gabung(m.map(x => x.h)), p: gabung(m.map(x => x.p)) }), semuaMobil = grup.flatMap(g => g.mobil), merah2 = { h: kepala(MERAH), p: kepala(GELAP) };

    l.isi(1, 1, 'REPORT PICKUP MOBIL DAN TIM', kepala(MERAH), { cs: K }); l.tinggi[1] = 30;
    // 1. Ringkasan per DP
    let r = 2; l.isi(r, 1, 'RINGKASAN PER DP', kepala(MERAH), { cs: 4 }); judulBlok(r); r++; l.tinggi[r] = 42;
    [[1, 'NO', MERAH, 1], [2, 'DROP POINT', MERAH, 2], [4, 'JUMLAH\nMOBIL', MERAH, 1], [5, 'TOTAL QTY SCAN\n(PAKET)', MERAH, 2], [7, 'JUMLAH\nRIT', MERAH, 1], [8, 'MOBIL\nTERISI', MERAH, 1], [9, 'FEE RIT\nSUPIR', MERAH, 1], [10, 'KETERANGAN', MERAH, 1], [11, 'TOTAL QTY SCAN\n(PAKET)', GELAP, 2], [13, 'JUMLAH\nRIT', GELAP, 1], [14, 'MOBIL\nTERISI', GELAP, 1], [15, 'FEE RIT\nSUPIR', GELAP, 1]].forEach(([c, x, bg, cs]) => l.isi(r, c, x, kepala(bg), { cs }));
    const a1 = r + 1;
    grup.forEach((g, i) => {
      r++; const mobil = g.mobil.filter(m => !m.tanpa), cek = mobil.filter(m => !['Sesuai', 'Belum ada data'].includes(m.ket)).length, kosong = mobil.filter(m => m.ket === 'Belum ada data').length, ket = [mobil.length < g.mobil.length ? (mobil.length ? 'Ada team tanpa mobil' : 'Team motor tanpa mobil') : '', cek ? cek + ' mobil perlu dicek' : '', kosong ? kosong + ' mobil belum ada data' : ''].filter(Boolean).join('\n') || 'Sesuai semua';
      l.tinggi[r] = [26, 26, 40, 56][ket.split('\n').length]; l.isi(r, 1, i + 1, sel); l.isi(r, 2, `${g.dp} ${NAMA_DP[g.dp] || ''}`.trim(), { ...tebal, rata: 'left' }, { cs: 2 }); l.isi(r, 4, mobil.length, { ...sel, fmt: 'angka' });
      barisTotal(r, total(g.mobil), { h: tebal, p: tebal }, () => ({})); l.isi(r, 10, ket, { tebal: 1, fg: cek || kosong ? MERAH : '000000' });
    });
    r++; l.tinggi[r] = 26; l.isi(r, 1, 'GRAND TOTAL', kepala(MERAH), { cs: 3 }); l.isi(r, 4, semuaMobil.filter(m => !m.tanpa).length, kepala(MERAH), jml(4, a1, r - 1)); barisTotal(r, total(semuaMobil), merah2, c => jml(c, a1, r - 1)); l.isi(r, 10, '', kepala(MERAH));
    r++; l.isi(r, 1, '', { garis: false }, { cs: K }); l.tinggi[r] = 12;
    // 2. Rincian mobil dan tim
    r++; l.isi(r, 1, 'RINCIAN MOBIL DAN TIM', kepala(MERAH), { cs: 4 }); judulBlok(r); r++; l.tinggi[r] = 42;
    ['NO', 'MOBIL', 'NAMA TIM', 'POSISI', 'QTY SCAN\nPER ORANG', 'TOTAL QTY\n1 TIM', 'JUMLAH\nRIT', 'MOBIL\nTERISI', 'FEE RIT\nSUPIR', 'KETERANGAN', 'QTY SCAN\nPER ORANG', 'TOTAL QTY\n1 TIM', 'JUMLAH\nRIT', 'MOBIL\nTERISI', 'FEE RIT\nSUPIR'].forEach((x, i) => l.isi(r, i + 1, x, kepala(i < 10 ? MERAH : GELAP)));
    const barisDP = []; let no = 0;
    grup.forEach(g => {
      r++; l.isi(r, 1, `${g.dp} ${NAMA_DP[g.dp] || ''}`.trim(), { bg: ABU, tebal: 1, rata: 'left' }, { cs: K }); l.tinggi[r] = 26; const a = r + 1;
      g.mobil.forEach(m => {
        const n = m.tim.length, q = r + 1, gb = { rs: n }; no++;
        l.isi(q, 1, no, sel, gb); l.isi(q, 2, m.tanpa ? 'TANPA\nMOBIL' : m.plat + '\n' + m.jenis, tebal, gb); if (n === 1) l.tinggi[q] = 40;
        m.tim.forEach((o, i) => {
          const s = o.peran === 'supir', g2 = { fg: o.hampa ? '808080' : '000000' };
          l.isi(q + i, 3, o.nama, { ...g2, tebal: s && !o.hampa, rata: 'left' }); l.isi(q + i, 4, s ? 'Supir' : 'Motor', g2);
          blok.forEach(([c, x]) => { l.isi(q + i, c, o[x] === null ? '-' : o[x], { ...sel, fmt: o[x] === null ? undefined : 'angka' }); l.isi(q + i, c + 4, s ? o['f' + x] : '-', { ...sel, tebal: s, fmt: s ? 'rupiah' : undefined }); });
        });
        blok.forEach(([c, x]) => { l.isi(q, c + 1, m[x].qty, { ...tebal, bg: KREM, fmt: 'angka' }, { ...gb, ...jml(c, q, q + n - 1) }); l.isi(q, c + 2, m[x].rit, { ...tebal, bg: KREM, fmt: 'angka' }, gb); isiPersen(q, c + 3, m[x], sel, gb); });
        l.isi(q, 10, m.ket, { tebal: 1, fg: m.ket === 'Sesuai' || m.ket.startsWith('Team') ? '000000' : MERAH }, gb); r += n;
      });
      const z = r; r++; barisDP.push(r); l.tinggi[r] = 26;
      l.isi(r, 1, 'TOTAL ' + g.dp, { ...tebal, bg: ABU }, { cs: 4 }); barisTotal(r, total(g.mobil), { h: { ...tebal, bg: ABU }, p: { ...tebal, bg: ABU } }, c => jml(c, a, z)); l.isi(r, 10, '', { bg: ABU });
    });
    r++; l.tinggi[r] = 28; l.isi(r, 1, 'GRAND TOTAL', kepala(MERAH), { cs: 4 }); barisTotal(r, total(semuaMobil), merah2, c => pilih(c, barisDP)); l.isi(r, 10, '', kepala(MERAH));
    r++; l.isi(r, 1, '', { garis: false }, { cs: K }); l.tinggi[r] = 10;
    r++; l.tinggi[r] = 58; l.isi(r, 1, 'CATATAN: Data qty di report ini adalah data pickup harian dan tidak menjadi acuan untuk data gaji.\nUntuk data gaji, qty yang diambil adalah qty paket pickup yang sudah di-TTD di tujuan.', { bg: 'FFF2CC', tebal: 1, rata: 'left' }, { cs: K });
    r++; l.isi(r, 1, '', { garis: false }, { cs: K }); l.tinggi[r] = 8;
    [['Cara baca:', 1], ['1 rit = 1 kali mobil antar paket ke gudang. Dihitung otomatis dari foto trip.'], ['Mobil terisi = rata-rata isi mobil tiap rit dibanding kapasitasnya (perkiraan). Hijau = 50% sampai 110%. Merah = di bawah 50%. Kuning = di atas 110%.'],
      ['Fee rit hanya untuk supir, dihitung per hari: rit 1 dan 2 Rp 0, rit 3 Rp 15.000, rit 4 dan seterusnya Rp 20.000 per rit.'], ...catatanRekap(B).map(x => ['Catatan: ' + x, 1, MERAH])]
      .forEach(([x, b, fg]) => { r++; l.isi(r, 1, x, { garis: false, rata: 'left', tebal: b, fg: fg || '000000' }, { cs: K }); });

    // Lembar rincian, hanya ada di Excel
    const daftar = (nama, judul, kolom, data) => {
      const s = window.buatLembar(nama, kolom.map(k => k[1])), a = 4, z = a + data.length - 1;
      s.isi(1, 1, judul, kepala(MERAH), { cs: kolom.length }); s.isi(2, 1, `${tulisTgl(awal)} s/d ${tulisTgl(tgl)}`, kepala(MERAH), { cs: kolom.length }); s.tinggi[3] = 42;
      kolom.forEach((k, i) => s.isi(3, i + 1, k[0], kepala(GELAP)));
      data.forEach((d, i) => d.forEach((v, c) => s.isi(a + i, c + 1, v, { ...sel, fmt: v === null || v === '-' ? undefined : kolom[c][2], rata: kolom[c][3] })));
      if (data.length) { const n = kolom.findIndex(k => k[4]); s.isi(z + 1, 1, 'GRAND TOTAL', kepala(MERAH), { cs: n }); kolom.forEach((k, c) => { if (c >= n) s.isi(z + 1, c + 1, k[4] ? jumlah(data, d => d[c]) : '', { ...kepala(MERAH), fmt: k[4] ? k[2] : undefined }, k[4] ? jml(c + 1, a, z) : {}); }); s.saring = `A3:${A(kolom.length)}${z}`; }
      s.beku = 3; return s;
    };
    const semua = B.flatMap(g => g.baris.map(b => ({ dp: g.nama, ...b }))), urutHari = (x, y) => x[0].localeCompare(y[0]);
    return [l,
      daftar('PER HARI', 'RINCIAN PER HARI', [['TANGGAL', 90, 'tanggal'], ['DP', 70], ['MOBIL', 100], ['SUPIR', 230, , 'left'], ['TOTAL QTY\nSCAN', 90, 'angka', , 1], ['KAPASITAS\n1 RIT', 90, 'angka'], ['RIT YANG\nDIBUTUHKAN', 100, 'angka', , 1], ['JUMLAH\nRIT', 70, 'angka', , 1], ['MOBIL\nTERISI', 80, 'persen'], ['FEE RIT\nSUPIR', 110, 'rupiah', , 1], ['HASIL', 150]], semua.flatMap(b => b.harian.map(x => [x.hari, b.dp, namaPlat(b), b.supir, x.qty, x.kap || null, x.butuh, x.rit, x.persen === null ? '-' : x.persen, x.fee, x.status || '-'])).sort(urutHari)),
      daftar('PER ORANG', 'QTY SCAN PER ORANG', [['TANGGAL', 90, 'tanggal'], ['DP', 70], ['MOBIL', 100], ['NAMA', 230, , 'left'], ['POSISI', 80], ['ID AKUN', 130], ['QTY SCAN', 90, 'angka', , 1]], semua.flatMap(b => b.akun.map(a => [a.hari, b.dp, namaPlat(b), a.nama, a.peran === 'supir' ? 'Supir' : 'Motor', a.akun || '-', a.qty])).sort(urutHari))];
  };
  $('l-rekap').addEventListener('click', async e => {
    const b = e.target.closest('button[data-r]'); if (!b || b.disabled) return;
    const bilang = x => { $('tz').textContent = x; }, tgl = tanggalReport(), nama = 'Report Pickup Mobil dan Tim ' + dariHari(tgl).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const r = susunRekap(''); if (!r.length) return bilang('Belum ada mobil di Database.');
    if (b.dataset.r === 'salin') {
      $('tz').style.whiteSpace = '';
      try { await navigator.clipboard.writeText(teksRekap(r)); bilang('Teks report tersalin.'); } catch { $('tz').style.whiteSpace = 'pre-wrap'; bilang(teksRekap(r)); }
      return;
    }
    b.disabled = true; bilang('Menyiapkan file…');
    try { const ok = b.dataset.r === 'excel' ? await window.simpanFile(nama + '.xlsx', window.buatExcel(lembarLaporan(tgl))) : await window.simpanFile(nama + '.png', await window.buatGambar(lembarLaporan(tgl)[0])); bilang(ok ? nama + ' tersimpan.' : 'Download dibatalkan.'); }
    catch (x) { bilang((x && x.pesan) || 'Gagal membuat file. Coba lagi.'); }
    b.disabled = false;
  });
  $('r-tg').value = $('r-tg').max = hariKerja(new Date());
  ['r-md', 'tp2', 'r-tg', 'r-gd'].forEach(i => { $(i).onchange = () => { rapiTanggal($('r-tg')); $('tz').textContent = ''; gambarRekap(); }; });

  // ---------- Layar: Muatan ----------
  // Ada dua data. TIM: gudang, supir, motor, dan kapasitas tiap mobil, diatur di menu Database.
  // MUATAN: qty per mobil per hari.
  // Qty disimpan bersama nama akunnya, jadi catatan lama tidak berubah kalau susunan tim diganti.
  let MUATAN = [], TIM = [], TIMLOKAL = [], ubahPlat = null;
  const TANPA = 'TEAM MOTOR TANPA MOBIL', platTim = g => 'TIM MOTOR ' + g, namaPlat = k => (k.tanpa || k.tanpaMobil ? 'TANPA MOBIL' : k.plat);
  const susunTim = () => {
    if (SERVER && !SRV.terbuka()) { // tanpa PIN hanya plat dan supir, untuk pilihan di Isi trip
      TIM = publik.mobil.map(x => ({ plat: x.plat, jenis: '', gudang: x.gudang, kap: 0, resmi: true, resign: [], akun: x.supir ? [{ nama: x.supir, akun: '', peran: 'supir' }] : [] })); return;
    }
    const resmi = (window.MOBIL || []).filter(x => x.tanpaMobil || x.supir || (x.motor || []).length || (x.resign || []).length).map(x => ({ plat: x.plat, jenis: x.jenis, gudang: x.gudang, manual: x.manual, tanpaMobil: !!x.tanpaMobil, kap: (!x.manual && ((window.KAPASITAS || { plat: {} }).plat[x.plat.replace(/ /g, '')] || {}).maks) || x.kap, resmi: true, resign: x.resign.map(o => ({ ...o, nama: o.nama.toUpperCase() })), akun: [{ nama: x.supir, akun: x.akun }, ...x.motor].map((o, i) => ({ nama: o.nama.toUpperCase(), akun: o.akun, peran: i ? 'motor' : 'supir' })).filter(o => o.nama) }));
    TIM = [...resmi, ...TIMLOKAL.filter(x => !resmi.some(r => r.plat === x.plat))]; // lokal: data contoh
  };
  const LEBIH_WAJAR = 1.1; // kapasitas itu perkiraan, jadi terisi sampai 110% masih dianggap cukup
  const bulat = v => { const x = String(v).replace(/\D/g, ''); return x === '' ? null : Number(x); }; // "5.122" dibaca 5122
  const rapiPlat = v => { const m = v.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/); return m ? m.slice(1).filter(Boolean).join(' ') : ''; };
  const urutPlat = (a, b) => a.localeCompare(b, 'id', { numeric: true });
  const simpanDi = async fn => { if (window.terkunci && window.terkunci()) throw { pesan: 'Masukkan PIN dulu.' }; return simpanLangsung(fn); };
  const simpanLangsung = fn => jalan('readwrite', (a, b, c, muatan, tim) => { fn(muatan, tim); });
  const pesanMuatan = (x, salah) => { $('u-pe').textContent = x; $('u-pe').style.color = salah ? 'var(--red)' : ''; };

  const nilai = (total, kap, rit) => {
    const butuh = Math.max(1, Math.ceil(total / kap)), isi = rit ? total / (rit * kap) : 0, lebih = rit - butuh, persen = bulatPersen(isi);
    const [status, jelek] = !rit ? ['Trip belum dicatat', 1] : isi > LEBIH_WAJAR ? ['Melebihi kapasitas', 1] : lebih > 1 ? ['Kurang optimal', 1] : lebih === 1 || isi < KURANG_ISI ? ['Perlu dicek', 1] : ['Sesuai', 0];
    return { butuh, persen, status, jelek, ket: `Butuh ${butuh} rit` + (rit ? `, jalan ${rit} rit, mobil terisi ${persen}.` : '.') + (status === 'Melebihi kapasitas' ? ' Cek trip yang belum dicatat, qty, atau angka kapasitasnya.' : '') };
  };
  // Membaca ulang muatan tidak boleh menimpa qty yang baru diketik. Jadi tunggu simpanan yang sedang berjalan,
  // dan kalau ada ketikan baru selama membaca, baca sekali lagi.
  let jedaKirim = 0;
  const kirimQty = async () => {
    try { await kuras(); const n = (await antrean()).filter(x => x.baris).length; pesanMuatan(n ? 'Tersimpan di HP, belum terkirim. Dikirim otomatis saat tersambung.' : 'Tersimpan.', n); }
    catch (e) { pesanMuatan(nantiLagi(e) ? 'Tersimpan di HP, belum terkirim. Dikirim otomatis saat tersambung.' : (e && e.pesan) || 'Gagal mengirim qty.', 1); }
  };
  let ketikan = 0, simpanan = Promise.resolve();
  const susunMuatan = async () => { // baris per orang dari server, ditimpa ketikan yang belum terkirim
    const m = {}, isi = [...(penuh ? penuh.muatan : []), ...(await antrean()).filter(x => x.baris).map(x => x.baris)];
    isi.forEach(b => {
      const id = b.hari + '|' + b.plat, r = m[id] = m[id] || { id, hari: b.hari, plat: b.plat, gudang: b.gudang, jenis: b.jenis || '', kap: b.kap, akun: [], ...(b.plat.startsWith('TIM MOTOR ') ? { tanpaMobil: true } : {}) };
      r.akun = r.akun.filter(a => a.nama !== b.nama); if (b.qty !== null) r.akun.push({ nama: b.nama, peran: b.peran, akun: b.akun, qty: b.qty });
    });
    return Object.values(m).filter(r => r.akun.length);
  };
  const bacaMuatan = async () => {
    if (SERVER) { for (;;) { await simpanan; const n = ketikan, d = SRV.terbuka() ? await susunMuatan() : []; if (n === ketikan) { MUATAN = d; return; } } }
    for (;;) {
      await simpanan; const n = ketikan, d = await jalan('readonly', (a, b, c, muatan) => muatan.getAll());
      if (n === ketikan) { MUATAN = d; return; }
    }
  };
  // Gabungan tim dan catatan hari itu untuk satu mobil.
  const kartu = (plat, h) => {
    const tim = TIM.find(x => x.plat === plat), m = MUATAN.find(x => x.id === h + '|' + plat);
    // Yang resign masih tampil di tanggal sebelum dan saat dia ditandai resign, sesudahnya tidak.
    const orang = tim ? [...tim.akun, ...(tim.resign || []).filter(o => h <= o.tanggal && !tim.akun.some(b => b.nama === o.nama)).map(o => ({ nama: o.nama, akun: o.akun, peran: o.peran }))] : [];
    const akun = (m ? m.akun : []).filter(a => a.qty !== null || !tim || orang.some(b => b.nama === a.nama)).map(a => ({ ...a }));
    orang.forEach(a => { if (!akun.some(b => b.nama === a.nama)) akun.push({ ...a, qty: null }); else akun.find(b => b.nama === a.nama).akun = a.akun; });
    // Urutan selalu sama: supir dulu, lalu sesuai susunan tim, lalu yang lain menurut nama.
    const ke = a => { const i = orang.findIndex(o => o.nama === a.nama); return i < 0 ? 999 : i; };
    akun.sort((a, b) => (a.peran === 'motor') - (b.peran === 'motor') || ke(a) - ke(b) || a.nama.localeCompare(b.nama));
    const total = akun.reduce((x, a) => x + (a.qty || 0), 0), kap = (tim || m || {}).kap || 0;
    const rit = TRIP.filter(x => x.plat === plat && x.hari === h && x.status !== 'tolak' && x.status !== 'gagal').length; // selalu dari trip yang difoto
    return { plat, hari: h, tim, tanpa: !!(tim || m || {}).tanpaMobil, gudang: (tim || m || {}).gudang || (TRIP.find(x => x.plat === plat && x.hari === h) || {}).gudang || '', akun, total, kap, rit, jenis: (tim || m || {}).jenis || '', ...(total && kap ? nilai(total, kap, rit) : {}) };
  };
  const kartuHari = h => [...new Set([...TIM.map(x => x.plat), ...MUATAN.filter(x => x.hari === h).map(x => x.plat), ...TRIP.filter(x => x.hari === h && x.status !== 'tolak').map(x => x.plat)])].map(p => kartu(p, h)).sort((a, b) => a.gudang.localeCompare(b.gudang) || urutPlat(a.plat, b.plat));
  const saringGudang = d => d.filter(k => !$('u-gf').value || !k.gudang || k.gudang === $('u-gf').value);

  const tulisHasil = (el, k, semua) => {
    const dobel = k.akun.filter(a => a.qty).flatMap(a => semua.filter(o => o.plat !== k.plat && o.akun.some(b => b.qty && b.nama === a.nama)).map(o => `${a.nama} juga diisi di ${o.plat}`));
    el.querySelector('.jm').textContent = angka(k.total);
    const isi = k.rit && k.total && k.kap ? k.total / (k.rit * k.kap) : 0, bm = el.querySelector('.bm'); // batang isi mobil
    bm.hidden = !isi; bm.className = 'bm' + (isi > LEBIH_WAJAR ? ' lbh' : isi < KURANG_ISI ? ' krg' : ''); bm.firstChild.style.width = Math.min(100, isi * 100) + '%';
    el.querySelector('.hs').innerHTML = (k.status ? `<b${k.jelek ? ' style="color:var(--red)"' : ''}>${k.status}.</b> ${k.ket}` : '') + (dobel.length ? `<br><span class="tnd">${aman(dobel.join('. '))}. Pastikan tidak terhitung dua kali.</span>` : '');
  };
  const gambarMuatan = () => {
    const h = $('u-tg').value, semua = h ? kartuHari(h) : [], d = saringGudang(semua);
    $('u-ls').innerHTML = d.map(k => `<article data-plat="${aman(k.plat)}"><header><div><b>${k.tanpa ? 'Team motor tanpa mobil' : aman(k.plat)}</b><small>${k.tanpa ? aman(k.gudang) + (k.akun.length ? '' : '<br>Motor belum diisi di menu Database') : k.kap ? `${k.gudang ? aman(k.gudang) + ', ' : ''}${aman(k.jenis)}, ±${angka(k.kap)} per rit${k.akun.some(a => a.peran === 'supir') ? '' : '<br>Supir belum diisi'}${k.akun.some(a => a.peran === 'motor') ? '' : '<br>Motor belum diisi'}` : 'Tim belum diisi di menu Database'}</small></div></header>` + (k.akun.length ? k.akun.map((a, i) => `<label class="uq"><span>${aman(a.nama)}<small>${a.peran === 'supir' ? 'Supir' : 'Motor'}${a.akun ? ', ' + aman(a.akun) : ''}</small></span><input autocomplete="off" inputmode="numeric" enterkeyhint="next" maxlength="8"${window.terkunci && window.terkunci() ? ' readonly' : ''} data-n="${aman(a.nama)}" value="${a.qty === null ? '' : angka(a.qty)}"></label>`).join('') + (k.tanpa ? '' : `<div class="uq"><span>Rit<small>${k.rit ? 'Otomatis dari Isi trip' : 'Belum ada trip di Isi trip'}</small></span><output>${k.rit}</output></div>`) + '<div class="uq tot"><span>Total qty scan</span><output class="jm"></output></div><div class="bm" hidden><i></i></div><p class="hs"></p>' : '') + '</article>').join('') || `<p class="mut" style="margin-top:14px">Belum ada mobil${semua.length ? ' di gudang ini' : ''}. Tambahkan di menu Database.</p>`;
    d.forEach((k, i) => { if (k.akun.length) tulisHasil($('u-ls').children[i], k, semua); });
    $('u-cp').hidden = !d.some(k => k.total);
  };

  // Qty langsung tersimpan saat diketik.
  $('u-ls').addEventListener('input', async e => {
    if (window.terkunci && window.terkunci()) return gambarMuatan(); // isi otomatis browser saat terkunci: kembalikan
    const art = e.target.closest('article'), h = $('u-tg').value, k = kartu(art.dataset.plat, h), id = h + '|' + k.plat;
    art.querySelectorAll('input').forEach(x => { const a = k.akun.find(y => y.nama === x.dataset.n); if (a) a.qty = bulat(x.value); });
    const ada = k.akun.some(a => a.qty !== null), m = { id, hari: h, plat: k.plat, gudang: k.gudang, jenis: k.jenis, kap: k.kap, akun: k.akun, ...(k.tanpa ? { tanpaMobil: true } : {}) };
    MUATAN = MUATAN.filter(x => x.id !== id); if (ada) MUATAN.push(m); ketikan++;
    const d = kartuHari(h);
    [...$('u-ls').children].forEach(a => { const x = d.find(y => y.plat === a.dataset.plat); if (x && x.akun.length) tulisHasil(a, x, d); });
    $('u-cp').hidden = !saringGudang(d).some(x => x.total);
    const a = k.akun.find(y => y.nama === e.target.dataset.n), b = { hari: h, plat: k.plat, gudang: k.gudang, jenis: k.jenis, kap: k.kap, nama: a.nama, peran: a.peran, akun: a.akun || '', qty: a.qty };
    const simpan = SERVER ? jalan('readwrite', (x, y, antre) => { antre.put({ id: `q|${id}|${a.nama}`, baris: b, cap: Math.random() }); }) : simpanDi(muatan => { if (ada) muatan.put(m); else muatan.delete(id); }); simpanan = simpan.catch(() => {});
    try { await simpan; if (SERVER) { pesanMuatan('Menyimpan…'); clearTimeout(jedaKirim); jedaKirim = setTimeout(kirimQty, 800); } else pesanMuatan('Tersimpan.'); }
    catch { pesanMuatan('Gagal menyimpan. Penyimpanan perangkat tidak bisa dipakai atau penuh.', 1); }
  });
  $('u-ls').addEventListener('change', e => { const n = bulat(e.target.value); e.target.value = n === null ? '' : angka(n); });
  $('u-ls').addEventListener('keydown', e => { // Enter pindah ke kolom qty berikutnya
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    const semua = [...$('u-ls').querySelectorAll('input')], lanjut = semua[semua.indexOf(e.target) + 1];
    e.preventDefault(); if (lanjut) lanjut.focus(); else e.target.blur();
  });
  $('u-tg').value = $('u-tg').max = hariKerja(new Date());
  $('u-gf').onchange = () => { $('u-cz').textContent = ''; gambarMuatan(); };
  const rapiTanggal = e => { if (!e.value || e.value > e.max) e.value = e.max; };
  $('u-tg').onchange = () => { rapiTanggal($('u-tg')); $('u-cz').textContent = ''; pesanMuatan(''); gambarMuatan(); };
  const teksMuatan = () => `*Muatan mobil pickup*\n${tulisHari($('u-tg').value)}\n` + saringGudang(kartuHari($('u-tg').value)).filter(k => k.total).map(k => `\n*${k.plat}${k.gudang ? ', ' + k.gudang : ''}*\n` + k.akun.map(a => `- ${a.nama} (${a.peran}): ${a.qty === null ? '-' : angka(a.qty)}`).join('\n') + `\nTotal: ${angka(k.total)} paket\n${k.status ? k.status + '. ' + k.ket : ''}\n`).join('');
  $('u-cp').onclick = async () => {
    try { await navigator.clipboard.writeText(teksMuatan()); $('u-cz').textContent = 'Muatan tersalin.'; }
    catch { $('u-cz').style.whiteSpace = 'pre-wrap'; $('u-cz').textContent = teksMuatan(); }
  };

  // ---------- Menu Database ----------
  // Satu sumber data untuk semua menu: plat, gudang, supir, motor, dan ID akunnya.
  const kabarData = x => { $('d-pe').textContent = x; };
  let bagian = 1; // menu di dalam Database: 1 kendaraan, 2 lokasi, 3 cadangan
  const letak = () => { $('cad').hidden = location.hash !== '#database' || bagian !== 3; $('ak1').hidden = !SERVER || location.hash !== '#trip'; };
  addEventListener('hashchange', letak);
  const gambarData = () => {
    letak();
    const tutup = !!(window.terkunci && window.terkunci()); [1, 2, 3].forEach(n => $('d-n' + n).setAttribute('aria-pressed', n === bagian));
    $('pk2').hidden = !tutup || bagian === 3; $('pk-d').textContent = bagian === 2 ? 'Gudang dan titik lokasi' : 'Kendaraan dan tim pickup';
    $('d-isi').hidden = tutup || bagian !== 1; $('tts').hidden = tutup || bagian !== 2; if (tutup) { $('d-ls').innerHTML = $('tt3').innerHTML = ''; return; }
    if (bagian === 2) tulisTitik();
    const semua = [...TIM, ...(window.MOBIL || []).filter(x => !TIM.some(y => y.plat === x.plat)).map(x => ({ plat: x.plat, jenis: x.jenis, gudang: '', akun: [] }))], q = $('d-q').value.trim().toUpperCase().replace(/\s+/g, '');
    const cocok = x => [x.plat, x.gudang, x.jenis, ...[...x.akun, ...(x.resign || [])].flatMap(a => [a.nama, a.akun || ''])].some(v => (v || '').toUpperCase().replace(/\s+/g, '').includes(q));
    const d = semua.filter(cocok), motor = semua.reduce((n, x) => n + x.akun.filter(a => a.peran === 'motor').length, 0), tanpa = semua.reduce((n, x) => n + x.akun.filter(a => !a.akun).length, 0), keluar = semua.reduce((n, x) => n + (x.resign || []).length, 0);
    $('d-jm').textContent = `${semua.filter(x => !x.tanpaMobil).length} mobil, ${semua.filter(x => x.akun.some(a => a.peran === 'supir')).length} supir, ${motor} motor${keluar ? `, ${keluar} resign` : ''}.` + (tanpa ? ` ${tanpa} orang belum ada ID akunnya.` : '');
    const grup = [...GUDANG, ''].map(g => [g, d.filter(x => (GUDANG.includes(x.gudang) ? x.gudang : '') === g).sort((a, b) => urutPlat(a.plat, b.plat))]).filter(x => x[1].length);
    $('d-ls').innerHTML = grup.map(([g, isi]) => `<h3>${g ? aman(g) : 'Gudang belum diisi'}</h3>` + isi.map(x => `<article data-plat="${aman(x.plat)}"><header><div><b>${x.tanpaMobil ? 'Team motor tanpa mobil' : aman(x.plat)}</b> <span class="mut">${x.tanpaMobil ? '' : aman(x.jenis)}${x.contoh ? ', contoh' : ''}</span></div><button type="button" class="tks">Ubah</button></header><table>${x.tanpaMobil || x.akun.some(a => a.peran === 'supir') ? '' : '<tr><td>Supir</td><td class="mut">Belum diisi</td><td></td></tr>'}${x.akun.map(a => `<tr><td>${a.peran === 'supir' ? 'Supir' : 'Motor'}</td><td>${aman(a.nama)}</td><td>${a.akun ? aman(a.akun) : '<span class="mut">Akun belum diisi</span>'}</td></tr>`).join('')}${!x.akun.some(a => a.peran === 'motor') ? '<tr><td>Motor</td><td class="mut">Belum diisi</td><td></td></tr>' : ''}${(x.resign || []).map(o => `<tr class="mut"><td>Resign</td><td>${aman(o.nama)}<small style="display:block">${o.peran === 'supir' ? 'Supir' : 'Motor'}, ditandai ${tulisHari(o.tanggal)}</small></td><td>${aman(o.akun || '')}</td></tr>`).join('')}</table></article>`).join('')).join('') || `<p class="mut" style="margin-top:14px">${q ? 'Tidak ketemu.' : 'Belum ada mobil.'}</p>`;
  };
  [1, 2, 3].forEach(n => { $('d-n' + n).onclick = () => { bagian = n; $('u-fm').hidden = $('g-fm').hidden = true; kabarData(''); kataTitik(''); gambarData(); }; });
  $('d-q').oninput = gambarData;
  $('d-ls').onclick = e => { if (e.target.className === 'tks') { bukaTim(e.target.closest('article').dataset.plat); } };
  $('d-tm').onclick = () => { bukaTim(''); };
  $('d-tt').onclick = () => {
    if (GUDANG.some(x => !TIM.some(y => y.plat === platTim(x)))) bukaTim('', '?'); else kabarData('Semua gudang sudah punya team tanpa mobil. Tekan Ubah di daftarnya.');
  };
  const tutupTim = () => { $('u-fm').hidden = true; };

  let kapOtomatis = true;
  let formTanpa = false; // formulir sedang dipakai untuk team tanpa mobil, jadi semua barisnya motor
  const peranBaris = i => (formTanpa || i ? 'motor' : 'supir');
  let resign = []; // yang resign di mobil yang sedang diubah
  const barisTim = (o = {}) => {
    const d = document.createElement('div'); d.className = 'tb';
    d.innerHTML = '<input autocomplete="off" maxlength="40" placeholder="Nama"><input autocomplete="off" maxlength="30" placeholder="ID akun"><button type="button" class="tks">Hapus</button>';
    d.children[0].value = o.nama || ''; d.children[1].value = o.akun || ''; d.dataset.lama = o.lama || ''; $('u-ak').append(d); namaiTim();
  };
  const namaiTim = () => [...$('u-ak').children].forEach((d, i) => {
    const x = formTanpa ? 'motor ' + (i + 1) : i ? 'motor ' + i : 'supir', [n, a, b] = d.children;
    n.placeholder = 'Nama ' + x + (x === 'supir' ? ' *' : ''); n.setAttribute('aria-label', 'Nama ' + x); a.setAttribute('aria-label', 'ID akun ' + x);
    const lama = !!d.dataset.lama; // orang yang sudah tersimpan ditandai resign, baris baru cukup dihapus
    b.textContent = lama ? 'Resign' : 'Hapus'; b.style.visibility = i || lama || formTanpa ? '' : 'hidden'; b.setAttribute('aria-label', b.textContent + ' ' + x);
  });
  const gambarResign = () => { $('u-rs').innerHTML = resign.map((o, i) => `<div class="rs"><span>${aman(o.nama)}, resign</span><button type="button" class="tks" data-i="${i}">Batalkan</button></div>`).join(''); };
  $('u-rs').onclick = e => {
    if (e.target.tagName !== 'BUTTON') return;
    const o = resign.splice(e.target.dataset.i, 1)[0], supir = $('u-ak').firstChild;
    if (o.peran === 'supir' && supir && !supir.children[0].value.trim()) { supir.children[0].value = o.nama; supir.children[1].value = o.akun; supir.dataset.lama = '1'; namaiTim(); } else barisTim({ ...o, lama: '1' });
    gambarResign();
  };
  const isiKapasitas = () => { // angka awal dari menu Kapasitas: ukuran plat kalau tersimpan, kalau tidak ukuran umum
    const k = window.KAPASITAS, plat = rapiPlat($('u-pl').value), punya = k && k.plat[plat.replace(/ /g, '')];
    if (k && !$('u-jn').options.length) $('u-jn').innerHTML = '<option value="">Pilih jenis</option>' + k.umum.map(x => `<option>${aman(x.jenis)}</option>`).join('');
    if (punya) $('u-jn').value = punya.jenis;
    $('u-jn').disabled = !!punya;
    const x = punya || (k && k.umum.find(u => u.jenis === $('u-jn').value));
    if (kapOtomatis) $('u-kp').value = x && x.maks ? angka(x.maks) : '';
    $('u-kk').textContent = !x || !x.maks ? '' : kapOtomatis ? `Otomatis dari ${punya ? 'ukuran ' + plat : 'ukuran umum ' + x.jenis} di menu Kapasitas, isi ${k.isi}. Ketik angka lain kalau sudah ada hitungan lapangan.` : `Diisi manual. Kosongkan untuk kembali ke hitungan otomatis, ±${angka(x.maks)}.`;
  };
  const bukaTim = (plat, gudangTanpa = '') => {
    formTanpa = !!gudangTanpa || TIM.some(x => x.plat === plat && x.tanpaMobil);
    ['u-wp', 'u-wj', 'u-wk', 'u-kk'].forEach(i => { $(i).hidden = formTanpa; });
    const k = plat ? kartu(plat, $('u-tg').value) : null, trip = plat && TRIP.find(x => x.plat === plat), nama = k && k.akun.length ? (k.tim ? k.tim.akun : k.akun).map(a => ({ nama: a.nama, akun: a.akun, lama: k.tim ? JSON.stringify({ nama: a.nama, akun: a.akun || '' }) : '' })) : [{ nama: trip ? trip.supir : '' }];
    if (!formTanpa && k && k.tim && !k.tim.akun.some(a => a.peran === 'supir')) { if (!k.tim.akun.length) nama.length = 0; nama.unshift({}); }
    resign = k && k.tim ? (k.tim.resign || []).map(o => ({ ...o })) : []; gambarResign();
    ubahPlat = k && k.tim ? plat : null; kapOtomatis = !(k && k.tim && (k.tim.manual || k.tim.contoh));
    $('u-pl').value = plat || ''; $('u-ak').innerHTML = ''; while (nama.length < 3) nama.push({}); nama.forEach(n => barisTim(n)); isiKapasitas();
    $('u-gd').value = (gudangTanpa !== '?' && gudangTanpa) || (k && k.gudang) || ''; $('u-gd').disabled = formTanpa && !!ubahPlat;
    if (k && k.jenis) $('u-jn').value = k.jenis; else if (!$('u-jn').disabled) { $('u-jn').value = ''; isiKapasitas(); }
    if (!kapOtomatis) $('u-kp').value = angka(k.kap);
    $('u-jd').textContent = formTanpa ? 'Team motor tanpa mobil' : ubahPlat ? 'Ubah ' + plat : 'Tambah mobil'; kabarData(''); $('u-hp').hidden = !ubahPlat; $('u-hp').textContent = 'Hapus'; $('u-fe').textContent = ''; $('u-ty').hidden = true;
    $('u-fm').hidden = false; $('u-fm').scrollIntoView({ block: 'start' });
  };
  $('u-bt').onclick = tutupTim;
  $('u-tb').onclick = () => { barisTim(); $('u-ak').lastChild.firstChild.focus(); };
  $('u-ak').onclick = e => {
    if (e.target.tagName !== 'BUTTON') return;
    const d = e.target.parentNode, supir = !formTanpa && d === $('u-ak').firstChild, [n, a] = d.children;
    if (d.dataset.lama) resign.push({ ...JSON.parse(d.dataset.lama === '1' ? JSON.stringify({ nama: n.value.trim().toUpperCase(), akun: a.value.trim() }) : d.dataset.lama), peran: supir ? 'supir' : 'motor', tanggal: hariKerja(new Date()) });
    if (supir) { n.value = a.value = ''; d.dataset.lama = ''; n.focus(); } else d.remove();
    namaiTim(); gambarResign();
  };
  $('u-pl').addEventListener('input', isiKapasitas); $('u-jn').onchange = () => { kapOtomatis = true; isiKapasitas(); };
  $('u-kp').addEventListener('input', () => { kapOtomatis = false; });
  $('u-kp').addEventListener('change', () => { const n = bulat($('u-kp').value); kapOtomatis = !n; if (n) $('u-kp').value = angka(n); isiKapasitas(); });
  isiKapasitas();
  $('u-sv').onclick = async () => {
    const salah = x => { $('u-fe').textContent = x; }, plat = formTanpa ? platTim($('u-gd').value) : rapiPlat($('u-pl').value), kap = bulat($('u-kp').value), orang = [...$('u-ak').children].map(d => ({ nama: d.children[0].value.trim().replace(/\s+/g, ' ').toUpperCase(), akun: d.children[1].value.trim() }));
    if (formTanpa && !$('u-gd').value) return salah('Pilih gudang.');
    if (!plat) return salah('Isi plat nomor dengan benar, contoh: D 1234 AB.');
    if (plat !== ubahPlat && TIM.some(x => x.plat === plat)) return salah((formTanpa ? 'Team tanpa mobil ' + $('u-gd').value : plat) + ' sudah ada. Cari di daftar, lalu tekan Ubah.');
    if (!formTanpa && !$('u-jn').value) return salah('Pilih jenis mobil.');
    if (!$('u-gd').value) return salah('Pilih gudang.');
    if (!formTanpa && !kap) return salah('Isi kapasitas 1 rit.');
    if (formTanpa ? !orang.some(o => o.nama) && !resign.length : false) return salah('Isi minimal satu nama motor.');
    if (!formTanpa && !orang[0].nama && !resign.some(o => o.peran === 'supir')) return salah('Isi nama supir.');
    if (orang.some(o => o.akun && !o.nama)) return salah('Ada ID akun yang belum ada namanya.');
    const isi = orang.map((o, i) => ({ ...o, peran: peranBaris(i) })).filter(o => o.nama), dobel = isi.map(o => o.nama).find((n, i, a) => a.indexOf(n) !== i), sama = (a, b) => a && b && a.toUpperCase() === b.toUpperCase();
    const akunDobel = isi.find((o, i) => isi.some((p, j) => j < i && sama(p.akun, o.akun)));
    if (akunDobel) return salah('ID akun ' + akunDobel.akun + ' terisi dua kali.');
    for (const x of TIM) if (x.plat !== ubahPlat) for (const o of isi) if (x.akun.some(a => sama(a.akun, o.akun))) return salah(`ID akun ${o.akun} sudah dipakai di ${x.plat}. Hapus dulu dari sana.`);
    if (dobel) return salah(dobel + ' terisi dua kali.');
    // Nama yang sudah tersimpan diganti: bisa salah ketik, bisa memang orangnya berganti. Akibatnya beda, jadi ditanya.
    const berubah = [...$('u-ak').children].map((d, i) => ({ d, i, lama: d.dataset.lama ? JSON.parse(d.dataset.lama) : null, baru: orang[i].nama })).filter(x => x.lama && x.baru && x.lama.nama !== x.baru);
    const tanya = berubah.find(x => x.d.dataset.putus !== x.baru + '|nama' && x.d.dataset.putus !== x.baru + '|ganti');
    if (tanya) {
      $('u-fe').textContent = ''; $('u-tt').textContent = `${tanya.lama.nama} diubah jadi ${tanya.baru}. Ini salah ketik, atau orangnya memang ganti?`; $('u-ty').hidden = false;
      const jawab = x => () => { tanya.d.dataset.putus = tanya.baru + '|' + x; $('u-ty').hidden = true; $('u-sv').click(); };
      $('u-t1').onclick = jawab('nama'); $('u-t2').onclick = jawab('ganti'); return;
    }
    const betul = berubah.filter(x => x.d.dataset.putus.endsWith('|nama')).map(x => [x.lama.nama, x.baru]);
    const keluar = [...resign, ...berubah.filter(x => x.d.dataset.putus.endsWith('|ganti')).map(x => ({ ...x.lama, peran: peranBaris(x.i), tanggal: hariKerja(new Date()) }))];
    const lama = ubahPlat, dulu = TIM.find(x => x.plat === lama), gudang = $('u-gd').value, jenis = $('u-jn').value;
    try {
      if (dulu && dulu.contoh) await simpanDi((_, tim) => { tim.delete(lama); tim.put({ plat, manual: true, jenis, gudang, kap, contoh: true, resign: keluar, akun: isi }); });
      else { await window.simpanMobil(lama, formTanpa ? { plat, tanpaMobil: true, gudang, motor: orang.filter(o => o.nama), resign: keluar } : { plat, jenis, gudang, kap, manual: !kapOtomatis, supir: orang[0].nama, akun: orang[0].akun, motor: orang.slice(1).filter(o => o.nama), resign: keluar }); await simpanDi((_, tim) => { tim.delete(plat); if (lama) tim.delete(lama); }); }
      for (const n of betul) { // kalau ada orang lain bernama sama di mobil lain, yang dibetulkan cukup di mobil ini
        const sama = TIM.some(x => x.plat !== lama && x.plat !== plat && x.akun.some(a => a.nama === n[0]));
        await ubahRiwayat(sama ? plat : '', '', n);
      }
      await muat(); kabarData(plat + ' tersimpan.'); tutupTim();
    } catch (e) { salah((e && e.pesan) || 'Gagal menyimpan. Coba lagi.'); }
  };
  $('u-hp').onclick = async () => {
    const resmi = (TIM.find(x => x.plat === ubahPlat) || {}).resmi;
    if ($('u-hp').textContent === 'Hapus') { $('u-hp').textContent = 'Ya, hapus ' + ubahPlat; $('u-fe').textContent = resmi && !formTanpa ? 'Mobil ini juga akan hilang dari menu Kapasitas dan Bensin.' : ''; return; }
    try { if (resmi) await window.hapusMobil(ubahPlat); await simpanDi((_, tim) => { tim.delete(ubahPlat); }); await muat(); kabarData(ubahPlat + ' dihapus. Qty yang sudah diisi tetap ada.'); tutupTim(); }
    catch (e) { $('u-fe').textContent = (e && e.pesan) || 'Gagal menghapus.'; }
  };

  // Isi trip ikut memakai data tim: pilih plat, supirnya terisi, dan sebaliknya.
  const namaSupir = x => (x.akun.find(a => a.peran === 'supir') || {}).nama || '';
  // Isian otomatis ikut berganti kalau pilihannya diganti, tapi nama yang diketik sendiri tidak ditimpa.
  let otomatis = { ts: '', tn: '' };

  // Plat atau nama yang dibetulkan di Database ikut dibetulkan di trip dan muatan yang sudah tersimpan.
  const ubahRiwayat = async (dari, plat, nama) => { // dari kosong = semua mobil
    if (SERVER) { await SRV.panggil('riwayat', { dari, ke: plat, nama }); return; }
    const cocok = p => !dari || p === dari, ganti = n => (nama && n === nama[0] ? nama[1] : n);
    await jalan('readwrite', (a, b, c, d) => {
      a.getAll().onsuccess = e => e.target.result.filter(x => cocok(x.plat) && (plat || x.supir === nama[0])).forEach(x => a.put({ ...x, plat: plat || x.plat, supir: ganti(x.supir) }));
      d.getAll().onsuccess = e => {
        const semua = e.target.result;
        semua.filter(m => cocok(m.plat) && (plat || m.akun.some(o => o.nama === nama[0]))).forEach(m => {
          const id = m.hari + '|' + (plat || m.plat);
          if (id !== m.id && semua.some(y => y.id === id)) return; // plat tujuan sudah punya catatan di tanggal itu
          if (id !== m.id) d.delete(m.id);
          d.put({ ...m, id, plat: plat || m.plat, akun: m.akun.map(o => ({ ...o, nama: ganti(o.nama) })) });
        });
      };
    });
    TRIP = await data.semua(); await bacaMuatan();
  };
  window.gantiPlat = async (lama, baru) => { if (lama !== baru) { await ubahRiwayat(lama, baru); if (SERVER) await muat(); else gambar(); } };

  // ---------- Pindah layar ----------
  const terkunci = () => !!(window.terkunci && window.terkunci()), JUDUL = { cek: 'Cek foto dan isian', muatan: 'Muatan harian', rekap: 'Rekap qty dan pencairan rit' };
  const gambar = () => {
    const boleh = layarBoleh();
    if (!boleh.includes(layar)) layar = boleh[0] || '';
    $('ns').hidden = boleh.length < 2; $('ns').style.gridTemplateColumns = `repeat(${boleh.length || 1}, minmax(0, 1fr))`;
    ['isi', 'cek', 'muatan', 'rekap'].forEach(l => { $('n-' + l).hidden = !boleh.includes(l); $('l-' + l).hidden = l !== layar || (l !== 'isi' && terkunci()); $('n-' + l).setAttribute('aria-pressed', l === layar); });
    $('ujb').hidden = layar !== 'isi' || !!SERVER;
    const tutup = layar !== 'isi' && terkunci(); $('pk1').hidden = !tutup; $('pk-j').textContent = JUDUL[layar] || '';
    if (layar && !tutup) ({ isi: gambarIsi, cek: gambarCek, muatan: gambarMuatan, rekap: gambarRekap })[layar]();
  };
  const muat = async paksa => {
    TRIP = await data.semua();
    await bacaMuatan();
    if (!SERVER) {
      TIMLOKAL = await jalan('readonly', (a, b, c, d, tim) => tim.getAll());
    }
    plat();
    $('ta1').textContent = (SERVER && server.pesan) || '';
    dispatchEvent(new Event('arsip'));
    if (paksa === true || layar !== 'cek' || !$('tc').querySelector('.als:not([hidden]), .ubt:not([hidden]), .hps:not([hidden])')) gambar(); // jangan ganggu isian yang sedang dibuka di Cek
  };

  // ---------- Cadangan ----------
  // Dipakai cadangan.js. Salinan harian dibuat sekali sehari saat aplikasi dibuka, disimpan 14 yang terakhir.
  const ambilSemua = async () => ({ trip: await jalan('readonly', a => a.getAll()), muatan: await jalan('readonly', (a, b, c, d) => d.getAll()), tim: await jalan('readonly', (a, b, c, d, e) => e.getAll()), gudang: daftarGudang().map(g => ({ ...g, ...(titik[g.kode] || {}) })) });
  const buatSalinan = async paksa => {
    const ada = await jalan('readonly', (a, b, c, d, e, f) => f.getAllKeys()), kini = Date.now();
    if (!paksa && ada.some(x => hari(new Date(x)) === hari(new Date(kini)))) return;
    const d = await ambilSemua(); if (!d.trip.length && !d.muatan.length) return;
    await jalan('readwrite', (a, b, c, m, e, f) => { f.put({ id: kini, ...d, kendaraan: window.KENDARAAN || {} }); ada.sort((x, y) => y - x).slice(13).forEach(x => f.delete(x)); });
  };
  window.arsip = {
    gudang: () => GUDANG, tambahGudang: d => { // hanya menambah yang belum ada
      const baru = d.filter(g => !GUDANG.includes(g.kode)); if (!baru.length) return;
      baru.forEach(g => { if (g.lat && g.lng) titik[g.kode] = { lat: g.lat, lng: g.lng }; }); aturGudang([...daftarGudang(), ...baru.map(({ kode, nama }) => ({ kode, nama }))]); simpanGudangLokal();
    }, ambil: ambilSemua, buatSalinan, segar: () => muat(),
    antre: async () => (await antrean()).filter(x => !x.gagal).length, jumlah: async () => ({ trip: await jalan('readonly', a => a.count()), foto: await jalan('readonly', (a, b) => b.count()), muatan: await jalan('readonly', (a, b, c, d) => d.count()) }),
    kunciFoto: () => jalan('readonly', (a, b) => b.getAllKeys()), foto: id => jalan('readonly', (a, b) => b.get(id)), simpanFoto: (id, x) => jalan('readwrite', (a, b) => { b.put(x, id); }),
    pulihkan: x => jalan('readwrite', (a, b, c, d, e) => { x.trip.forEach(y => a.put(y)); x.muatan.forEach(y => d.put(y)); x.tim.forEach(y => e.put(y)); }),
    salinan: async () => (await jalan('readonly', (a, b, c, d, e, f) => f.getAll())).map(x => ({ id: x.id, trip: x.trip.length, muatan: x.muatan.length })).reverse(), ambilSalinan: id => jalan('readonly', (a, b, c, d, e, f) => f.get(id)),
  };

  const layarBoleh = () => ['isi', 'cek', 'muatan', 'rekap'];
  $('uji').hidden = !!SERVER;
  document.documentElement.classList.toggle('server', !!SERVER);
  $('ak1').onclick = async () => { $('ta1').textContent = 'Memuat…'; await kuras().catch(() => {}); await muat(); };
  const kirimSisa = async () => {
    if (!SERVER || document.hidden || !['#trip', '#database'].includes(location.hash)) return;
    await kuras().catch(() => {}); if (!$('u-ls').contains(document.activeElement)) await muat().catch(() => {});
  };
  addEventListener('online', kirimSisa); addEventListener('hashchange', kirimSisa);
  document.addEventListener('visibilitychange', kirimSisa); setInterval(kirimSisa, 60000);

  ['isi', 'cek', 'muatan', 'rekap'].forEach(l => { $('n-' + l).onclick = () => { tutupKamera(); gantiHari(); layar = l; $('tz').textContent = ''; gambar(); }; });
  const plat = () => { susunTim(); gambarData(); $('dlp').innerHTML = [...new Set([...(window.PLAT_TERSIMPAN || []), ...TIM.filter(x => !x.tanpaMobil).map(x => x.plat)])].map(p => `<option value="${aman(p)}">`).join(''); };
  const segar = () => { plat(); if (terkunci() && layar !== 'isi') return; if (layar === 'muatan' && !$('u-ls').contains(document.activeElement)) gambarMuatan(); if (layar === 'isi') gambarIsi(); if (layar === 'rekap') gambarRekap(); };
  addEventListener('plat', segar); plat();
  addEventListener('kunci', async () => { // PIN dimasukkan atau dikunci lagi
    $('u-fm').hidden = $('g-fm').hidden = true; if (terkunci()) { penuh = null; Object.keys(alamat).forEach(k => { URL.revokeObjectURL(alamat[k]); delete alamat[k]; }); $('tc').innerHTML = $('u-ls').innerHTML = $('tr').innerHTML = ''; $('tz').textContent = ''; }
    gambar(); gambarData(); if (!SERVER) return;
    $('ta1').textContent = $('d-pe').textContent = 'Memuat…'; if (!terkunci()) await kuras().catch(() => {}); await muat().catch(() => {}); $('d-pe').textContent = server.pesan;
  });
  addEventListener('kapasitas', () => { isiKapasitas(); segar(); });
  // Aplikasi yang dibiarkan terbuka semalaman: batas tanggal ikut maju. Data juga dibaca ulang, siapa tahu diubah di tab lain.
  const gantiHari = () => ['u-tg', 'r-tg'].forEach(i => { const e = $(i), kini = hariKerja(new Date()); if (e.max !== kini) { if (e.value === e.max) e.value = kini; e.max = kini; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; gantiHari(); if (!SERVER && !$('u-ls').contains(document.activeElement)) muat().catch(() => {}); });

  // ---------- Data contoh ----------
  const fotoContoh = (nama, w) => new Promise(ok => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 480;
    x.fillStyle = '#777'; x.fillRect(0, 0, 640, 480); x.fillStyle = '#ddd'; x.fillRect(120, 90, 400, 210);
    x.fillStyle = '#fff'; x.font = 'bold 44px sans-serif'; x.fillText('FOTO CONTOH', 150, 385); x.font = '28px sans-serif'; x.fillText(nama + '  ' + jam(w) + '  ' + tulisHari(hari(w)), 60, 435);
    c.toBlob(ok, 'image/jpeg', 0.7);
  });
  $('tx').onclick = async () => {
    if (sibuk) return; sibuk = true;
    // Kemarin, supaya jam contohnya selalu sudah lewat. [supir, plat, gudang, jam, menit, telat kirim, jarak dari gudang]
    const D = [['CONTOH A', 'D 1001 AA', 'SOG19', 9, 10, 4], ['CONTOH A', 'D 1001 AA', 'SOG19', 11, 30, 5], ['CONTOH A', 'D 1001 AA', 'SOG19', 14, 5, 3], ['CONTOH A', 'D 1001 AA', 'SOG19', 16, 40, 6], ['CONTOH A', 'D 1001 AA', 'SOG19', 19, 15, 5],
      ['CONTOH B', 'D 1002 BB', 'SOG39', 10, 0, 5], ['CONTOH B', 'D 1002 BB', 'SOG39', 10, 15, 4], ['CONTOH B', 'D 1002 BB', 'SOG39', 15, 0, 145, 4200],
      ['CONTOH C', 'D 1003 CC', 'SOG27A', 17, 0, 5], ['CONTOH D', 'D 1004 DD', 'SOG27A', 9, 30, 5], ['CONTOH D', 'D 1004 DD', 'SOG27A', 12, 0, 4], ['CONTOH D', 'D 1004 DD', 'SOG27A', 15, 10, 6], ['CONTOH D', 'D 1004 DD', 'SOG27A', 18, 20, 5]];
    try {
      const usang = TRIP.filter(t => t.id.startsWith('contoh-')).map(t => t.id);
      await jalan('readwrite', (trip, foto) => { usang.forEach(i => { trip.delete(i); foto.delete(i); }); });
      for (const [i, [supir, pl, gudang, j, mn, telat, jarak = 40]] of D.entries()) {
        const w = new Date(); w.setDate(w.getDate() - 1); w.setHours(j, mn, 0, 0);
        const f = await fotoContoh(supir, w);
        await data.tambah({ id: 'contoh-' + Date.now() + '-' + i, gudang, supir, plat: pl, waktu: +w, kirim: +w + telat * 60000, hari: hariKerja(w), lokasi: { lat: -6.9, lng: 107.6, akurasi: 10 }, jarak, jamHp: false, bedaJam: 0, status: 'cek', alasan: '' }, f);
      }
      const kmr = new Date(); kmr.setDate(kmr.getDate() - 1);
      const h = hari(kmr), kap = (window.KAPASITAS && window.KAPASITAS.umum[0].maks) || 3000;
      const tim = [['D 1001 AA', [['CONTOH A', 2900], ['MOTOR A1', 3400], ['MOTOR A2', 3500]]], ['D 1002 BB', [['CONTOH B', 800], ['MOTOR B1', 1200], ['MOTOR B2', 1500]]], ['D 1003 CC', [['CONTOH C', 2000], ['MOTOR C1', 2500], ['MOTOR C2', 1500]]], ['D 1004 DD', [['CONTOH D', 700], ['MOTOR D1', 1100], ['MOTOR D2', 1200]]]];
      await simpanDi((muatan, simpanTim) => tim.forEach(([plat, orang], n) => {
        const akun = orang.map(([nama, qty], i) => ({ peran: i ? 'motor' : 'supir', nama, qty }));
        muatan.put({ id: h + '|' + plat, hari: h, plat, jenis: 'Gran Max', kap, akun });
        simpanTim.put({ plat, jenis: 'Gran Max', gudang: ['SOG19', 'SOG39', 'SOG27A', 'SOG27A'][n], kap, contoh: true, akun: akun.map(({ nama, peran }) => ({ nama, peran })) });
      }));
      $('u-tg').value = h;
      if (layar !== 'muatan') layar = 'cek'; saring = 'cek'; await muat();
    } catch { $('tu').textContent = 'Gagal menyimpan contoh.'; }
    sibuk = false;
  };
  const simpanGudangLokal = () => { localStorage.setItem('trip-gudang', JSON.stringify(daftarGudang())); localStorage.setItem('trip-titik', JSON.stringify(titik)); };
  const tulisTitik = () => {
    $('tt3').innerHTML = GUDANG.map(g => `<article data-g="${aman(g)}"><div><b>${aman(g)}</b><small>${aman(NAMA_DP[g] || 'Nama belum diisi')}</small><small>${titik[g] ? `<a href="https://www.google.com/maps?q=${Number(titik[g].lat)},${Number(titik[g].lng)}" target="_blank" rel="noopener">${Number(titik[g].lat)}, ${Number(titik[g].lng)}</a>` : 'Titik belum diisi'}</small></div><button type="button" class="tks">Ubah</button></article>`).join('');
  };
  // Menerima salinan dari Google Maps: "-7.05, 107.55" atau "(-7.05, 107.55)". Koma desimal juga dibaca.
  const bacaTitik = x => {
    const a = (x.match(/-?\d+\.\d+/g) || []).length === 2 ? x.match(/-?\d+\.\d+/g) : x.match(/-?\d+,\d+/g) || [], [lat, lng] = a.map(y => Number(y.replace(',', '.')));
    if (a.length !== 2) return 'Isi dua angka, contoh: -7.012345, 107.512345.';
    if (lat < -11.5 || lat > 6.5 || lng < 94 || lng > 142) return 'Titiknya di luar Indonesia. Cek urutannya: lintang dulu (-7…), lalu bujur (107…).';
    return { lat, lng };
  };
  const kataTitik = x => { $('tt5').textContent = x; };
  const kataForm = (x, salah) => { $('g-fe').textContent = x; $('g-fe').style.color = salah ? 'var(--red)' : ''; };
  let ubahGudang = ''; // kode yang sedang diubah, kosong berarti gudang baru
  const bukaGudang = g => {
    ubahGudang = g; $('g-jd').textContent = g ? 'Ubah ' + g : 'Tambah gudang'; $('g-kd').value = g; $('g-kd').disabled = !!g; // kode dipakai di trip lama, jadi tidak bisa diganti
    $('g-nm').value = NAMA_DP[g] || ''; $('ttk').value = titik[g] ? `${titik[g].lat}, ${titik[g].lng}` : ''; $('g-hp').hidden = !g; $('g-hp').textContent = 'Hapus'; delete $('g-hp').dataset.yakin;
    kataForm(''); kataTitik(''); $('g-fm').hidden = false; $('g-fm').scrollIntoView({ block: 'start' });
  };
  $('tt4').onclick = () => bukaGudang('');
  $('tt3').onclick = e => { if (e.target.className === 'tks') bukaGudang(e.target.closest('article').dataset.g); };
  $('g-bt').onclick = () => { $('g-fm').hidden = true; };
  const kirimGudang = isi => perintahBaru('gudang', isi);
  $('tt2').onclick = async () => {
    const kode = $('g-kd').value.trim().toUpperCase().replace(/\s+/g, ''), nama = $('g-nm').value.trim().replace(/\s+/g, ' ').toUpperCase(), l = $('ttk').value.trim() ? bacaTitik($('ttk').value) : null;
    if (!/^[A-Z0-9]{2,12}$/.test(kode)) return kataForm('Isi kode gudang, hanya huruf dan angka. Contoh: SOG40.', 1);
    if (!ubahGudang && GUDANG.includes(kode)) return kataForm(`Gudang ${kode} sudah ada.`, 1);
    if (!nama) return kataForm('Isi nama gudang.', 1);
    if (typeof l === 'string') return kataForm(l, 1);
    $('tt2').disabled = true; kataForm('Menyimpan…');
    try {
      if (SERVER) await kirimGudang({ kode, nama, lat: l ? l.lat : '', lng: l ? l.lng : '', baru: !ubahGudang });
      if (l) titik[kode] = l; else delete titik[kode];
      aturGudang([...daftarGudang().filter(g => g.kode !== kode), { kode, nama }]); if (!SERVER) simpanGudangLokal();
      $('g-fm').hidden = true; tulisTitik(); kataTitik(`${kode} tersimpan.` + (l ? ' Tekan angkanya untuk memastikan di peta.' : ' Titik lokasinya belum diisi.'));
    } catch (e) { kataForm((e && e.pesan) || 'Gagal menyimpan gudang.', 1); }
    $('tt2').disabled = false;
  };
  $('g-hp').onclick = async () => {
    const g = ubahGudang, dipakai = TIM.some(x => x.gudang === g) || TRIP.some(x => x.gudang === g) || MUATAN.some(x => x.gudang === g);
    if (dipakai) return kataForm(`${g} masih dipakai di data kendaraan, trip, atau qty, jadi tidak bisa dihapus.`, 1);
    if (GUDANG.length < 2) return kataForm('Minimal harus ada satu gudang.', 1);
    if (!$('g-hp').dataset.yakin) { $('g-hp').dataset.yakin = 1; $('g-hp').textContent = 'Ya, hapus'; return; }
    $('g-hp').disabled = true;
    try {
      if (SERVER) await kirimGudang({ hapus: g });
      delete titik[g]; aturGudang(daftarGudang().filter(x => x.kode !== g)); if (!SERVER) simpanGudangLokal();
      $('g-fm').hidden = true; tulisTitik(); kataTitik(g + ' dihapus.');
    } catch (e) { kataForm((e && e.pesan) || 'Gagal menghapus.', 1); }
    $('g-hp').disabled = false;
  };
  $('tt6').onclick = () => {
    if (!navigator.geolocation) return kataForm('Lokasi tidak didukung di perangkat ini.', 1);
    kataForm('Mencari lokasi…');
    navigator.geolocation.getCurrentPosition(p => {
      const l = dariPosisi(p);
      if (l.akurasi > 100) return kataForm(`Lokasi belum akurat (${angka(l.akurasi)} m). Coba di luar ruangan.`, 1);
      $('ttk').value = `${l.lat.toFixed(6)}, ${l.lng.toFixed(6)}`; kataForm(`Akurasi ${angka(l.akurasi)} m. Tekan Simpan kalau sudah benar.`);
    }, () => kataForm('Lokasi tidak bisa dibaca. Izinkan lokasi, lalu coba lagi.', 1), { enableHighAccuracy: true, timeout: 20000 });
  };
  $('tc0').onclick = async () => {
    if (sibuk) return;
    try {
      const plat = TIMLOKAL.filter(x => x.contoh).map(x => x.plat);
      await jalan('readwrite', (trip, foto, _, muatan, tim) => {
        TRIP.filter(x => x.id.startsWith('contoh-')).forEach(x => { trip.delete(x.id); foto.delete(x.id); });
        MUATAN.filter(x => plat.includes(x.plat)).forEach(x => muatan.delete(x.id)); plat.forEach(x => tim.delete(x));
      });
      await muat(); $('tu').textContent = 'Data contoh sudah dihapus. Data lain tidak berubah.';
    } catch { $('tu').textContent = 'Gagal menghapus.'; }
  };
  let yakin = false;
  $('th').onclick = async () => {
    if (!yakin) { yakin = true; $('th').textContent = 'Ya, hapus semuanya'; $('tu').textContent = 'Semua trip, foto, dan qty di perangkat ini akan hilang, termasuk data asli.'; return; }
    yakin = false; $('th').textContent = 'Hapus semua trip dan qty';
    try { await buatSalinan(true); await data.hapusSemua(); await muat(); $('tu').textContent = 'Semua trip, foto, dan qty sudah dihapus. Kalau salah tekan, trip dan qty masih bisa dikembalikan dari Cadangan data, tapi tanpa foto.'; } catch { $('tu').textContent = 'Gagal menghapus.'; }
  };

  if (!SERVER) setTimeout(() => buatSalinan().catch(() => {}), 3000); // tunggu data kendaraan termuat dulu
  (SERVER ? kuras().catch(() => {}).then(muat) : muat()).catch(() => kabar('Penyimpanan perangkat tidak bisa dipakai di tampilan ini.', 1));
}
