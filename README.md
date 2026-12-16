# Amanah Kas · Keuangan Mushola

Aplikasi pencatatan keuangan mushola berbasis **PWA (Progressive Web App)**. Bisa dipasang langsung dari browser — tanpa Play Store, tanpa App Store, tanpa APK, dan tanpa biaya langganan. Data tersimpan di perangkat masing-masing (offline-first), tanpa akun dan tanpa server basis data.

**Alamat aplikasi:** https://mushola.qiqinas.workers.dev/

![Panduan instalasi Amanah Kas: cara pasang di Android lewat Chrome dan di iPhone lewat Safari, fitur utama, alamat aplikasi, serta pengingat backup data](docs/panduan-instalasi.webp)

---

## Daftar isi

1. [Fitur](#1-fitur)
2. [Instalasi di HP Android (Google Chrome)](#2-instalasi-di-hp-android-google-chrome)
3. [Instalasi melalui menu Pengaturan](#3-instalasi-melalui-menu-pengaturan)
4. [Instalasi di iPhone (Safari)](#4-instalasi-di-iphone-safari)
5. [Cara menggunakan tanpa internet](#5-cara-menggunakan-tanpa-internet)
6. [Keamanan data dan backup](#6-keamanan-data-dan-backup)
7. [Untuk pengembang](#7-untuk-pengembang)
8. [Kesimpulan](#8-kesimpulan)

---

## 1. Fitur

- **Catat Kas** — pencatatan pemasukan dan pengeluaran kas mushola.
- **Kelola Kegiatan** — jadwal dan agenda kegiatan mushola.
- **Laporan Keuangan** — rekapitulasi otomatis, siap dicetak/diekspor ke PDF.
- **QR & Informasi** — QR donasi/informasi, kontak, dan profil mushola.
- **Direktori Pengurus** — data pengurus beserta jabatan dan kontak.
- **Bisa offline** — seluruh fitur inti tetap berjalan tanpa internet setelah aplikasi siap offline.
- **Backup terenkripsi** — data bisa diamankan dan dipindahkan ke perangkat lain dengan kata sandi sendiri.

---

## 2. Instalasi di HP Android (Google Chrome)

### Langkah 1 — Buka aplikasi

1. Buka **Google Chrome** di HP Android.
2. Ketik alamat berikut di kolom alamat:

   ```
   https://mushola.qiqinas.workers.dev/
   ```

3. Tunggu sampai halaman **Beranda Amanah Kas** terbuka.

### Langkah 2 — Buka menu Chrome

1. Tekan ikon **tiga titik (⋮)** di kanan atas Chrome.
2. Cari menu **Instal dan buat pintasan**.
3. Tekan menu tersebut.

### Langkah 3 — Pilih Instal

Akan muncul dua pilihan:

- **Instal** — memasang Amanah Kas sebagai aplikasi PWA.
- **Buat pintasan** — hanya membuat ikon yang membuka aplikasi melalui Chrome.

Disarankan memilih **INSTAL** agar aplikasi dipasang sebagai aplikasi web (tampil layar penuh, tanpa bilah alamat).

### Langkah 4 — Selesaikan instalasi

1. Tekan **Instal**.
2. Tunggu proses pemasangan.
3. Setelah selesai, ikon **Amanah Kas** tersedia di daftar aplikasi atau layar utama HP.

### Langkah 5 — Jalankan aplikasi

1. Kembali ke layar utama HP.
2. Cari ikon **Amanah Kas**.
3. Tekan ikon tersebut dan tunggu aplikasi terbuka.

Aplikasi sekarang dapat dijalankan lewat ikonnya tanpa perlu mengetik alamat website setiap kali.

---

## 3. Instalasi melalui menu Pengaturan

Cara alternatif apabila menu instalasi Chrome tidak muncul:

1. Buka Amanah Kas melalui Chrome.
2. Masuk ke menu **Pengaturan** di bagian bawah aplikasi.
3. Gulir ke bagian paling bawah.
4. Cari bagian **Pasang di iPhone / perangkat lain**.
5. Tekan tombol **Pasang aplikasi** jika tersedia.
6. Ikuti petunjuk yang muncul sampai selesai.

Tombol pemasangan bergantung pada dukungan browser dan perangkat. Jika tombol tidak muncul, gunakan langkah pada bagian 2 (Android) atau bagian 4 (iPhone).

---

## 4. Instalasi di iPhone (Safari)

Untuk pengguna iPhone, gunakan **Safari**.

1. Buka aplikasi **Safari**.
2. Masukkan alamat:

   ```
   https://mushola.qiqinas.workers.dev/
   ```

3. Tunggu sampai aplikasi terbuka.
4. Tekan tombol **Bagikan (Share)** di Safari.
5. Pilih **Tambahkan ke Layar Utama (Add to Home Screen)**.
6. Jika tersedia, aktifkan pilihan **Open as Web App**.
7. Tekan **Tambah (Add)**.
8. Tunggu sampai ikon Amanah Kas muncul di layar utama iPhone.
9. Tekan ikon tersebut untuk menjalankan aplikasi.

> **Penting:** jangan membuka alamat melalui pratinjau browser di WhatsApp atau aplikasi chat. Gunakan Safari secara langsung, dan selalu buka alamat yang sama agar data yang tersimpan tetap terbaca.

---

## 5. Cara menggunakan tanpa internet

Amanah Kas menggunakan sistem penyimpanan lokal (offline-first). Setelah kesiapan offline terpenuhi, fitur berikut tetap berjalan tanpa internet:

- Pencatatan pemasukan kas.
- Pencatatan pengeluaran kas.
- Melihat laporan kas.
- Mengelola kegiatan mushola.
- Mengelola data pengurus.
- Membuat dan melihat QR.

Cara memeriksa kesiapan offline:

1. Buka Amanah Kas menggunakan ikon aplikasi.
2. Masuk ke menu **Pengaturan**.
3. Gulir ke kartu **Pasang di iPhone / perangkat lain** — di situ ada status kesiapan offline (mis. "File aplikasi siap offline").
4. Kartu **Privasi & penyimpanan** menegaskan bahwa data utama tersimpan lokal dan menampung tombol **Hapus semua data aplikasi** — jangan ditekan sebelum membuat backup.
5. Jika status masih "Menyiapkan file offline…", biarkan aplikasi terbuka sebentar dalam keadaan terhubung internet sampai statusnya berubah.

---

## 6. Keamanan data dan backup

Data utama Amanah Kas disimpan **secara lokal pada perangkat masing-masing**. Artinya:

- Data tidak otomatis tersinkronisasi ke HP lain.
- Data HP Android tidak otomatis muncul di iPhone.
- Menghapus data browser dapat menyebabkan kehilangan data.
- Menghapus aplikasi atau penyimpanan browser juga berisiko menghilangkan data lokal.

### Cara membuat backup

1. Buka menu **Pengaturan**.
2. Cari bagian **Backup & pemulihan**.
3. Masukkan kata sandi minimal 8 karakter.
4. Tekan **Buat backup**.
5. Simpan file backup di tempat aman (HP, Google Drive, atau flashdisk).
6. Simpan kata sandi backup dengan baik.

Untuk memindahkan data ke perangkat lain, gunakan file backup Web dan menu **Pulihkan backup** pada perangkat tujuan.

### Catatan

- Backup Web tidak kompatibel dengan backup Android/iOS native.
- File backup dienkripsi menggunakan kata sandi.
- Kata sandi yang terlupa tidak dapat dipulihkan.
- Lakukan backup secara berkala.
- Jangan pernah menaruh file backup di folder publik atau membagikannya bersama kata sandinya.

---

## 7. Untuk pengembang

Proyek ini **tanpa langkah build**: semua berkas statis berada di root dan folder root itulah yang menjadi *output directory* saat deploy.

```text
index.html             halaman masuk (satu-satunya halaman, SPA)
styles.css             gaya tampilan
core.js                model data, validasi, format, backup terenkripsi
app.js                 render antarmuka, navigasi, registrasi service worker
sw.js                  service worker (cache shell, mode offline)
manifest.webmanifest   manifest PWA (nama, ikon, start_url)
_headers               header cache untuk Netlify / Cloudflare Pages
vercel.json            header cache + rewrite SPA untuk Vercel
wrangler.jsonc         konfigurasi Cloudflare Workers (Static Assets, SPA)
.assetsignore          daftar berkas yang tidak diunggah wrangler
vendor/qrcode.js       pustaka QR lokal
icons/                 ikon PWA (192, 512, maskable, apple-touch)
docs/                  gambar panduan instalasi (WebP, ~175 KB)
```

Beberapa aturan penting saat mengubah berkas shell:

- Naikkan versi cache di `sw.js` (`amanah-kas-shell-v4` → `v5`) setiap kali berkas shell berubah, lalu deploy ulang.
- `sw.js` **tidak boleh** dikirim dengan `Cache-Control: no-store` — Chrome dan Firefox menolak registrasi service worker dan mode offline hilang. Gunakan `max-age=0, must-revalidate`, seperti yang sudah diatur di `_headers` dan `vercel.json`.
- Pendaftaran service worker memakai `updateViaCache: 'none'`, dan aset shell dipasang dengan `cache: 'reload'`, supaya pembaruan tidak tertahan cache CDN.

Panduan deploy lengkap (Vercel, Netlify, Cloudflare Pages, GitHub Pages) ada di [DEPLOY-PWA.md](DEPLOY-PWA.md).

### Menjalankan secara lokal

Aplikasi cukup dibuka dari server statis sederhana, misalnya:

```bash
python3 -m http.server 8080
```

lalu buka `http://localhost:8080`. Service worker hanya aktif di `https://` atau `localhost`.

---

## 8. Kesimpulan

Amanah Kas merupakan aplikasi PWA yang dapat dipasang tanpa biaya melalui browser. Tidak membutuhkan:

- Google Play Store.
- Apple App Store.
- Biaya berlangganan.
- Instalasi APK.
- Koneksi internet terus-menerus untuk fitur offline yang sudah siap.

**Rekomendasi:** gunakan ikon Amanah Kas yang sudah dipasang di layar utama, dan lakukan backup secara rutin untuk menjaga keamanan data keuangan mushola.
