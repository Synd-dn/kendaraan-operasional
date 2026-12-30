// Pembuat file laporan: Excel (.xlsx) dan gambar (.png). Tidak tahu soal trip, hanya menerima data yang sudah jadi.
(() => {
  // ---------- Excel ----------
  // File .xlsx sebenarnya ZIP berisi beberapa XML. Dibuat sendiri supaya tetap jalan tanpa internet.
  const xml = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const huruf = i => (i > 25 ? huruf(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  const tabel = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = tabel[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  // file: [[nama, teks]] atau [[nama, Blob, crc]]. Foto tetap berupa Blob supaya memori HP tidak penuh.
  const zip = (file, tipe = XLSX) => {
    const isi = [], daftar = []; let posisi = 0;
    for (const [nama, teks, sidik] of file) {
      const foto = sidik !== undefined, n = new TextEncoder().encode(nama), d = foto ? teks : new TextEncoder().encode(teks), c = foto ? sidik : crc(d), besar = foto ? d.size : d.length;
      const kepala = (tanda, pusat) => {
        const v = new DataView(new ArrayBuffer(pusat ? 46 : 30)); let o = 0;
        const w2 = x => { v.setUint16(o, x, true); o += 2; }, w4 = x => { v.setUint32(o, x, true); o += 4; };
        w4(tanda); if (pusat) w2(20); w2(20); w2(0x800); w2(0); w2(0); w2(0x21); w4(c); w4(besar); w4(besar); w2(n.length); w2(0);
        if (pusat) { w2(0); w2(0); w2(0); w4(0); w4(posisi); }
        return new Uint8Array(v.buffer);
      };
      daftar.push(kepala(0x02014b50, true), n);
      const a = kepala(0x04034b50, false); isi.push(a, n, d); posisi += a.length + n.length + besar;
    }
    const pusat = daftar.reduce((a, x) => a + x.length, 0), v = new DataView(new ArrayBuffer(22));
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, file.length, true); v.setUint16(10, file.length, true); v.setUint32(12, pusat, true); v.setUint32(16, posisi, true);
    return new Blob([...isi, ...daftar, new Uint8Array(v.buffer)], { type: tipe });
  };
  window.buatZip = async file => {
    const siap = [];
    for (const [nama, x] of file) siap.push(x instanceof Blob ? [nama, x, crc(new Uint8Array(await x.arrayBuffer()))] : [nama, x]);
    return zip(siap, 'application/zip');
  };
  // Membaca ZIP yang dibuat aplikasi ini (tanpa kompresi). File lain atau yang terpotong ditolak.
  window.bacaZip = async file => {
    const ekor = new DataView(await file.slice(Math.max(0, file.size - 22)).arrayBuffer());
    if (ekor.byteLength < 22 || ekor.getUint32(0, true) !== 0x06054b50) throw new Error('bukan zip');
    const n = ekor.getUint16(10, true), besar = ekor.getUint32(12, true), awal = ekor.getUint32(16, true), v = new DataView(await file.slice(awal, awal + besar).arrayBuffer()), hasil = [];
    for (let i = 0, o = 0; i < n; i++) {
      if (v.getUint32(o, true) !== 0x02014b50 || v.getUint16(o + 10, true) !== 0) throw new Error('zip lain');
      const isi = v.getUint32(o + 24, true), pn = v.getUint16(o + 28, true), mulai = v.getUint32(o + 42, true) + 30 + pn;
      const nama = new TextDecoder().decode(new Uint8Array(v.buffer, o + 46, pn)); hasil.push({ nama, ambil: tipe => file.slice(mulai, mulai + isi, tipe) }); o += 46 + pn + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
    }
    return hasil;
  };
  const serial = h => { const [y, m, d] = h.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000 + 25569; };

  // Satu lembar = kisi sel seperti di Excel: { nama, lebar: [piksel], tinggi: { baris: piksel }, sel: [{ r, c, rs, cs, v, f, g }], beku, saring }.
  // g (gaya): { bg, fg, tebal, rata, fmt, garis }. Gambar dan Excel dibuat dari kisi yang sama, jadi isinya pasti sama.
  const POLA = { angka: '#,##0;-#,##0;"-"', rupiah: '"Rp" #,##0;-"Rp" #,##0;"-"', persen: '0.00%', tanggal: 'dd-mm-yyyy' };
  const TINGGI = 22;
  window.buatLembar = (nama, lebar) => {
    const l = { nama, lebar, tinggi: {}, sel: [] };
    l.isi = (r, c, v, g = {}, o = {}) => { l.sel.push({ r, c, rs: 1, cs: 1, v, g, ...o }); };
    return l;
  };

  window.buatExcel = lembar => {
    const gaya = [''], isi = ['none', 'gray125'], huruf_ = [], pola = Object.keys(POLA);
    const nomor = (daftar, x) => { const i = daftar.indexOf(x); return i < 0 ? daftar.push(x) - 1 : i; };
    nomor(huruf_, '0|000000');
    const nomorGaya = g => nomor(gaya, [nomor(huruf_, `${g.tebal ? 1 : 0}|${g.fg || '000000'}`), g.bg ? nomor(isi, g.bg) : 0, g.garis === false ? 0 : 1, g.fmt ? 164 + pola.indexOf(g.fmt) : 0, g.rata || 'center'].join('|'));
    const satu = l => {
      const baris = {}, gabung = [];
      l.sel.forEach(s => {
        const n = nomorGaya(s.g);
        for (let r = s.r; r < s.r + s.rs; r++) for (let c = s.c; c < s.c + s.cs; c++) {
          const a = huruf(c - 1) + r, awal = r === s.r && c === s.c;
          (baris[r] = baris[r] || []).push([c, !awal || s.v === null || s.v === undefined || s.v === '' ? `<c r="${a}" s="${n}"/>`
            : typeof s.v === 'number' || s.g.fmt === 'tanggal' ? `<c r="${a}" s="${n}">${s.f ? `<f>${xml(s.f)}</f>` : ''}<v>${s.g.fmt === 'tanggal' ? serial(s.v) : s.v}</v></c>`
            : `<c r="${a}" s="${n}" t="inlineStr"><is><t xml:space="preserve">${xml(s.v)}</t></is></c>`]);
        }
        if (s.rs > 1 || s.cs > 1) gabung.push(`${huruf(s.c - 1)}${s.r}:${huruf(s.c + s.cs - 2)}${s.r + s.rs - 1}`);
      });
      const data = Object.keys(baris).map(Number).sort((a, b) => a - b).map(r => `<row r="${r}" ht="${(l.tinggi[r] || TINGGI) * 0.75}" customHeight="1">${baris[r].sort((a, b) => a[0] - b[0]).map(x => x[1]).join('')}</row>`).join('');
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">${l.beku ? `<pane ySplit="${l.beku}" topLeftCell="A${l.beku + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${l.lebar.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${(w / 7).toFixed(2)}" customWidth="1"/>`).join('')}</cols><sheetData>${data}</sheetData>${l.saring ? `<autoFilter ref="${l.saring}"/>` : ''}${gabung.length ? `<mergeCells count="${gabung.length}">${gabung.map(x => `<mergeCell ref="${x}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.3" right="0.3" top="0.3" bottom="0.3" header="0" footer="0"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
    };
    nomorGaya({ garis: false });
    const xmlLembar = lembar.map(satu); // dijalankan dulu, karena sekalian mengumpulkan gaya
    const tipe = 'http://schemas.openxmlformats.org/', kantor = tipe + 'officeDocument/2006/relationships', awalan = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', hitam = n => `<${n} style="thin"><color rgb="FF000000"/></${n}>`;
    const xf = gaya.map(x => { if (!x) return '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'; const [f, b, t, n, r] = x.split('|'); return `<xf numFmtId="${n}" fontId="${f}" fillId="${b}" borderId="${t}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${r}" vertical="center" wrapText="1"${r === 'left' ? ' indent="1"' : ''}/></xf>`; });
    return zip([
      ['[Content_Types].xml', `${awalan}<Types xmlns="${tipe}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `${awalan}<Relationships xmlns="${tipe}package/2006/relationships"><Relationship Id="rId1" Type="${kantor}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${awalan}<workbook xmlns="${tipe}spreadsheetml/2006/main" xmlns:r="${kantor}"><sheets>${lembar.map((l, i) => `<sheet name="${xml(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${awalan}<Relationships xmlns="${tipe}package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${kantor}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${kantor}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${awalan}<styleSheet xmlns="${tipe}spreadsheetml/2006/main"><numFmts count="${pola.length}">${pola.map((p, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(POLA[p])}"/>`).join('')}</numFmts><fonts count="${huruf_.length}">${huruf_.map(x => { const [b, w] = x.split('|'); return `<font>${b === '1' ? '<b/>' : ''}<sz val="11"/><color rgb="FF${w}"/><name val="Calibri"/></font>`; }).join('')}</fonts><fills count="${isi.length}">${isi.map((x, i) => `<fill>${i < 2 ? `<patternFill patternType="${x}"/>` : `<patternFill patternType="solid"><fgColor rgb="FF${x}"/></patternFill>`}</fill>`).join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(hitam).join('')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xf.length}">${xf.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...xmlLembar.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
    ]);
  };

  // ---------- Gambar ----------
  // Melukis lembar yang sama dengan Excel, dua sampai tiga kali ukuran layar supaya tajam saat diperbesar.
  const tampil = (v, f) => {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v !== 'number') return f === 'tanggal' ? v.split('-').reverse().join('-') : String(v);
    if (f === 'persen') return (Math.round(v * 1e4) / 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    return !v ? '-' : (f === 'rupiah' ? 'Rp ' : '') + v.toLocaleString('id-ID');
  };
  window.buatGambar = l => {
    const T = 8, kiri = [T], atas = [T], baris = Math.max(...l.sel.map(s => s.r + s.rs - 1));
    l.lebar.forEach((w, i) => { kiri[i + 1] = kiri[i] + w; });
    for (let r = 1; r <= baris; r++) atas[r] = atas[r - 1] + (l.tinggi[r] || TINGGI);
    const L = kiri[l.lebar.length] + T, H = atas[baris] + T, skala = Math.min(2.5, Math.sqrt(16e6 / (L * H))); // batas ukuran kanvas di iPhone
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(L * skala); c.height = Math.round(H * skala); x.scale(skala, skala);
    x.fillStyle = '#fff'; x.fillRect(0, 0, L, H); x.textBaseline = 'middle';
    const kotak = s => [kiri[s.c - 1], atas[s.r - 1], kiri[s.c + s.cs - 1] - kiri[s.c - 1], atas[s.r + s.rs - 1] - atas[s.r - 1]];
    l.sel.forEach(s => { if (s.g.bg) { x.fillStyle = '#' + s.g.bg; x.fillRect(...kotak(s)); } });
    x.strokeStyle = '#000'; x.lineWidth = 1; l.sel.forEach(s => { if (s.g.garis !== false) x.strokeRect(...kotak(s)); });
    l.sel.forEach(s => {
      const [a, b, w, h] = kotak(s), teks = tampil(s.v, s.g.fmt).split('\n'), rata = s.g.rata || 'center'; let n = 15;
      const huruf = () => { x.font = `${s.g.tebal ? 700 : 400} ${n}px Calibri, Carlito, "Segoe UI", Roboto, Arial, sans-serif`; };
      huruf(); while (n > 9 && Math.max(...teks.map(t => x.measureText(t).width)) > w - 8) { n -= 0.5; huruf(); }
      x.fillStyle = '#' + (s.g.fg || '000000'); x.textAlign = rata;
      teks.forEach((t, i) => x.fillText(t, rata === 'left' ? a + 5 : rata === 'right' ? a + w - 5 : a + w / 2, b + h / 2 + (i - (teks.length - 1) / 2) * n * 1.15 + 1));
    });
    return new Promise((ok, gagal) => c.toBlob(b => (b ? ok(b) : gagal(new Error('gambar'))), 'image/png'));
  };

  // ---------- Simpan ----------
  // Hasil: true tersimpan, false dibatalkan pengguna. Selain itu melempar { pesan }.
  window.simpanFile = async (nama, blob) => {
    if (window.claude && window.claude.use) {
      const d = await window.claude.use('downloads');
      if (!d) throw { pesan: 'Download tidak tersedia di tampilan ini. Buka di browser atau komputer.' };
      try { await d.save({ filename: nama, data: blob }); return true; }
      catch (e) {
        if (e && e.code === 'declined') return false;
        throw { pesan: e && e.code === 'host_unavailable' ? 'Aplikasi ini belum bisa menyimpan file. Buka halamannya di browser atau komputer.' : 'Gagal download. Coba lagi.' };
      }
    }
    const file = new File([blob], nama, { type: blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return true;
  };
})();
