// Kunci PIN. Tanpa PIN hanya bisa foto rit, melihat trip hari ini, serta menghitung di Kapasitas dan Bensin.
// Kalau tersambung ke Google Sheets, PIN dicek di server dan data lain memang tidak dikirim sebelum PIN benar.
// Kalau belum tersambung, PIN dicek di sini lewat sidiknya (hash). Itu hanya mencegah orang biasa.
(() => {
  const GARAM = '', SIDIK = '', PUTARAN = 600000;
  const BUTUH_PIN = ['#sv1', '#del', '#fs', '#md', '#d-tm', '#d-tt', '#d-ls .tks', '#u-fm button:not(#u-bt)', '#tc button:not([data-a=foto])', '#u-ls input', '#u-cp', '#l-rekap [data-r]', '#tt2', '#tx', '#tc0', '#th', '#cu', '#cr', '#ch2', '.bukapin'].join(',');
  const SESI = 'pin-buka';
  let buka = false, salah = 0, tunggu = 0, tujuan = null;
  const SRV = window.SRV;
  try { buka = SRV ? SRV.terbuka() : sessionStorage.getItem(SESI) === '1'; } catch {}

  const d = document.createElement('dialog');
  d.id = 'pin'; d.className = 'kotak'; d.setAttribute('aria-labelledby', 'pin-j');
  d.innerHTML = '<h2 id="pin-j">Masukkan PIN</h2><form><p>PIN dibutuhkan untuk membuka bagian ini.</p><label for="pin-i">PIN</label><input id="pin-i" type="password" inputmode="numeric" autocomplete="off" maxlength="12"><p class="err" id="pin-e" aria-live="polite"></p><div class="act"><button class="pri" id="pin-ok">Buka</button><button type="button" id="pin-x">Batal</button></div></form>';
  document.body.append(d);
  const $ = i => document.getElementById(i), tombol = $('kunci');

  const terapkan = () => { tombol.hidden = !buka; document.documentElement.classList.toggle('terkunci', !buka); document.querySelectorAll('#u-ls input').forEach(x => { x.readOnly = !buka; }); };
  window.terkunci = () => !buka;
  const simpan = () => { if (SRV) { if (!buka) SRV.keluar(); } else try { buka ? sessionStorage.setItem(SESI, '1') : sessionStorage.removeItem(SESI); } catch {} terapkan(); dispatchEvent(new Event('kunci')); };
  const minta = el => { tujuan = el; $('pin-i').value = ''; $('pin-e').textContent = ''; if (!d.open) d.showModal(); $('pin-i').focus(); };

  const cocok = async pin => {
    if (!SIDIK) return false;
    const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const garam = Uint8Array.from(GARAM.match(/../g), x => parseInt(x, 16));
    const bit = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: PUTARAN }, kunci, 256);
    return [...new Uint8Array(bit)].map(x => x.toString(16).padStart(2, '0')).join('') === SIDIK;
  };
  d.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const pin = $('pin-i').value.trim(), kata = t => { $('pin-e').textContent = t; };
    if (!pin || $('pin-ok').disabled) return;
    if (Date.now() < tunggu) return kata(`Terlalu sering salah. Coba lagi ${Math.ceil((tunggu - Date.now()) / 1000)} detik lagi.`);
    $('pin-ok').disabled = true; kata('Memeriksa…');
    let ok = false, bisa = true;
    let galat = '';
    try { if (SRV) { await SRV.masuk(pin); ok = true; } else ok = await cocok(pin); } catch (x) { if (SRV) galat = (x && x.pesan) || 'Gagal memeriksa PIN.'; else bisa = false; }
    $('pin-ok').disabled = false; $('pin-i').value = '';
    if (!d.open) { if (SRV && ok) SRV.keluar(); return; } // sudah dibatalkan
    if (galat) { kata(galat); return $('pin-i').focus(); }
    if (!SRV && !SIDIK) return kata('PIN baru bisa dipakai setelah aplikasi tersambung ke Google Sheets.');
    if (!bisa) return kata('PIN tidak bisa diperiksa di tampilan ini. Buka lewat alamat https.');
    if (!ok) { salah++; if (salah % 5 === 0) tunggu = Date.now() + 30000; kata('PIN salah.'); return $('pin-i').focus(); }
    salah = 0; buka = true; simpan(); const el = tujuan; tujuan = null; d.close();
    // Lanjutkan yang tadi ditekan, supaya tidak perlu menekan dua kali.
    // Kolom isian di-blur dulu, supaya browser sadar kolomnya sekarang bisa diketik.
    if (el && el.isConnected) { if (el.tagName === 'INPUT') { el.blur(); el.focus(); } else el.click(); }
  };
  $('pin-x').onclick = () => d.close();
  d.addEventListener('close', () => { $('pin-i').value = ''; });
  tombol.onclick = () => { buka = false; simpan(); };

  const jaga = e => {
    if (buka) return;
    const el = e.target.closest && e.target.closest(BUTUH_PIN); if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation(); minta(el);
  };
  addEventListener('click', jaga, true); addEventListener('beforeinput', jaga, true);
  addEventListener('kunci-habis', () => { if (buka) { buka = false; simpan(); } });
  terapkan();
})();
