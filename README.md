# Kendaraan operasional

Satu aplikasi web (PWA) untuk iPhone, Android, dan komputer. Isinya kapasitas paket per trip dan bensin harian.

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
| `data.js` | Simpan dan baca data |
| `cadangan.js` | Unduh dan pulihkan data |
| `sw.js` | Mode offline |
| `manifest.webmanifest` | Nama, ikon, dan warna aplikasi |

`app.js` tidak tahu data disimpan di mana. Itu sebabnya nanti pindah ke Firebase cukup dengan mengganti `data.js`.

## Yang perlu diingat

- Data tersimpan **per perangkat**. HP dan laptop tidak otomatis sama.
- Data hilang kalau data browser dihapus. Unduh cadangan secara rutin.
- Jangan upload file cadangan ke GitHub karena berisi plat nomor.
