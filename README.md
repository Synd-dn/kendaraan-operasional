# Kendaraan operasional

Satu aplikasi web (PWA) untuk iPhone, Android, dan komputer. Isinya kapasitas paket, bensin harian, trip mobil pickup dengan foto, qty scan tim, dan report.

## Pasang ke GitHub Pages

1. Buat repository baru di GitHub, misalnya `kendaraan-operasional`.
2. Upload semua isi folder ini, termasuk folder `icons`. File `index.html` harus ada di bagian paling luar.
3. Buka **Settings > Pages**. Pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu beberapa menit. Alamatnya: `https://USERNAME.github.io/kendaraan-operasional/`

Jangan dibuka dengan klik dua kali pada `index.html`. Pemasangan dan mode offline hanya jalan lewat alamat `https`.

## Pasang di perangkat

- **iPhone:** buka di Safari, tekan Bagikan, lalu Tambah ke Layar Utama.
- **Android:** buka di Chrome, tekan menu titik tiga, lalu Instal aplikasi atau Tambahkan ke layar utama.
- **Komputer:** buka di Chrome atau Edge, tekan ikon instal di kolom alamat.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Tampilan |
| `app.js` | Rumus dan interaksi |
| `server.js` | Alamat Google Sheets |
| `jaringan.js` | Kirim dan ambil data dari Google Sheets |
| `data.js` | Simpan dan baca data di perangkat |
| `trip.js` | Menu Trip |
| `pin.js` | Kunci PIN |
| `laporan.js` | Membuat file Excel dan gambar |
| `cadangan.js` | Unduh dan pulihkan data |
| `sw.js` | Mode offline |
| `manifest.webmanifest` | Nama, ikon, dan warna aplikasi |

## Yang perlu diingat

- Alamat Google Sheets diisi di `server.js`. Setelah itu semua HP memakai data yang sama, dan foto masuk ke Google Drive.
- PIN dicek di Google Sheets. Jangan menulis PIN di file mana pun di sini.
- Trip dan qty yang belum terkirim menunggu di HP. Jangan hapus aplikasi atau data browser sebelum semuanya terkirim.
- Jangan upload file cadangan ke GitHub karena berisi nama dan plat nomor.
- Upload semua file sekaligus setiap ada versi baru.
