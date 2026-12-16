# Amanah Kas PWA — panduan deployment HTTPS

Amanah Kas Web ialah PWA offline-first. Data transaksi disimpan di browser/peranti yang digunakan, tanpa akaun dan tanpa sinkronisasi antarperanti. ZIP deployment tidak mengandungi data pengguna.

## 1. Isi pakej

Muat naik **isi** ZIP `Amanah-Kas-Web-PWA.zip` ke hosting static. Struktur di dalam hosting perlu bermula seperti ini:

```text
index.html
styles.css
core.js
app.js
manifest.webmanifest
sw.js
_headers          (Netlify / Cloudflare Pages)
vercel.json       (Vercel)
wrangler.jsonc    (Cloudflare Workers — Static Assets)
.assetsignore     (daftar fail yang tidak diunggah oleh wrangler)
vendor/qrcode.js
icons/...
```

Jangan ubah nama fail atau pindahkan folder `vendor` dan `icons`. Fail `_headers` dan `vercel.json` adalah konfigurasi hosting; projek ini tidak menggunakan langkah build, jadi kedua-duanya berada di root (bukan di `dist/` atau `public/`).

## 2. Syarat hosting

- URL mesti menggunakan `https://` untuk service worker, enkripsi backup, dan pemasangan PWA di iPhone.
- Hosting static sudah mencukupi; tidak perlu database atau server aplikasi.
- Pastikan `sw.js` boleh dibaca sebagai JavaScript dan `manifest.webmanifest` sebagai manifest web. Hosting moden biasanya menetapkan jenis ini secara automatik.
- Jangan letakkan fail backup `.amanah` di folder awam.

### Pilihan mudah: Netlify Drop

1. Buka `https://app.netlify.com/drop` dan log masuk.
2. Seret folder hasil unzip yang mengandungi `index.html` ke halaman Drop.
3. Buka URL `https://...netlify.app` yang diberikan.
4. Jika mahu, tetapkan domain sendiri dan aktifkan HTTPS dalam tetapan domain.

### Pilihan Netlify dan Cloudflare Pages

Kedua-duanya membaca fail `_headers` di root output. Projek ini tiada langkah build, jadi `_headers` sudah ada di root dan akan dihantar bersama laman. Isinya:

```text
/sw.js
  Cache-Control: public, max-age=0, must-revalidate
  Service-Worker-Allowed: /

/index.html
  Cache-Control: no-cache, must-revalidate

/manifest.webmanifest
  Cache-Control: no-cache, must-revalidate
  Content-Type: application/manifest+json; charset=utf-8

/manifest.json
  Cache-Control: no-cache, must-revalidate

/*
  X-Content-Type-Options: nosniff
```

Kenapa `must-revalidate`, bukan `no-store`: skrip service worker yang dihantar dengan `no-store` ditolak oleh Chrome/Firefox semasa pendaftaran (spesifikasi memerlukan skrip SW boleh masuk cache HTTP), dan aplikasi kehilangan mode offline. `max-age=0, must-revalidate` sudah menjamin pembaruan langsung dikesan — sama seperti yang dipakai Vercel — tanpa merosakkan pemasangan SW. Untuk manifest, `no-store` tidak merosakkan apa-apa tetapi tidak memberi kelebihan berbanding `no-cache`; header di atas dipakai supaya ketiga-tiga hosting berkelakuan serupa.

Di **Cloudflare**, pastikan juga **Caching → Cache Rules** tidak menetapkan "Cache Everything" untuk `/sw.js`; jika tidak, header origin ini diabaikan. Di **Netlify** tiada tetapan tambahan diperlukan.

### Pilihan Vercel

Projek ini menyertakan `vercel.json` di root. Fail ini mengatur dua hal penting:

- `/sw.js` dan manifest dihantar dengan `Cache-Control: public, max-age=0, must-revalidate`, sehingga service worker sentiasa memeriksa versi baharu dan tidak tertahan di cache CDN.
- `/sw.js` mendapat `Service-Worker-Allowed: /`, jadi skop pendaftaran boleh meliputi seluruh domain.
- `rewrites` mengembalikan `index.html` untuk rute dalaman (SPA), tetapi fail beraabjad sambungan (`.js`, `.css`, `.png`, `.webmanifest`, dan sebagainya) tidak ditulis semula, supaya aset shell tidak bertukar menjadi HTML.

Langkah di Vercel:

1. Import repository GitHub projek ini di Vercel sebagai **Other** (tanpa framework).
2. Biarkan perintah build kosong dan *output directory* di root (kerana `index.html` berada di root).
3. Deploy, lalu buka domain `https://...vercel.app` dan semak **Pengaturan** dalam aplikasi.
4. Setelah mengemas kini fail shell, naikkan versi cache dalam `sw.js` (contoh `amanah-kas-shell-v5` → `v6`) lalu deploy semula.

Catatan: projek ini menggunakan nama manifest `manifest.webmanifest`. Blok header untuk `manifest.json` hanya menjadi cadangan jika nama fail itu ditukar kelak.

### Pilihan Cloudflare Workers (Static Assets)

Projek ini menyertakan `wrangler.jsonc` di root. **Penting: projek ini tiada langkah build**, jadi direktori aset ialah root (`./`) — bukan `./dist`. Jangan tukar `assets.directory` ke `./dist` selagi belum ada proses build yang benar-benar mengisi folder itu.

Isi konfigurasi:

```jsonc
{
  "name": "mushola",
  "compatibility_date": "2026-01-01",
  "assets": {
    "directory": "./",
    "not_found_handling": "single-page-application",
    "run_worker_first": false
  }
}
```

- `not_found_handling: "single-page-application"` — rute dalaman yang tidak cocok dengan fail statis dilayani `index.html`, setara `rewrites` dalam `vercel.json`. Fail yang ada sambungan (`.js`, `.css`, `.png`, `.webmanifest`) tetap dihantar sebagai fail, tidak bertukar menjadi HTML.
- `run_worker_first: false` — aplikasi ini murni statis dan tidak mempunyai kode Worker; permintaan terus dilayani aset.
- `.assetsignore` menyenaraikan fail yang tidak perlu diunggah (`.git`, `adjuntos`, `docs`, `README.md`, `DEPLOY-PWA.md`, `MEMORIA.md`, `wrangler.jsonc`, `vercel.json`). Fail aplikasi, `icons/`, dan `vendor/` tetap diunggah.

Deploy:

```bash
npx wrangler deploy      # butuh Node.js dan `npx wrangler login` sekali
npx wrangler dev         # uji di localhost
```

**Perhatian header di Workers: Cloudflare Workers tidak membaca `_headers`** (fail itu hanya dibaca Cloudflare **Pages** dan Netlify). Jadi jaminan `Cache-Control: public, max-age=0, must-revalidate` untuk `sw.js` tidak otomatis berlaku bila deploy lewat Workers. Semak dengan:

```bash
curl -I https://<domain-anda>/sw.js
```

Header `cache-control` mesti `public, max-age=0, must-revalidate` (bukan `no-store`). Jika nilai lain muncul, atur lewat **Cache Rules** di dashboard Cloudflare untuk path `/sw.js` (bypass cache) atau gunakan Cloudflare Pages yang membaca `_headers` apa adanya.

### Pilihan lain

GitHub Pages, Cloudflare Pages, Firebase Hosting, atau mana-mana static hosting HTTPS boleh digunakan. Untuk GitHub Pages di subfolder, muat naik isi pakej ke root repository atau kekalkan semua fail dalam satu folder yang sama; pautan relatif pada aplikasi menyokong pemasangan dari subfolder.

## 3. Pemeriksaan selepas upload

Buka URL HTTPS itu dan pergi ke **Pengaturan**:

1. Pastikan status menyatakan file aplikasi siap offline.
2. Buat transaksi ujian kecil dan muat semula halaman.
3. Buat backup Web dengan kata laluan sekurang-kurangnya 8 aksara, kemudian simpan fail `.amanah` di Files/iCloud Drive atau storan selamat.
4. Padam transaksi ujian jika perlu.
5. Uji pemulihan menggunakan salinan backup. Kata laluan yang betul memulihkan data; kata laluan yang salah mesti memaparkan mesej ralat dan data lama kekal.

Data aplikasi berada pada origin browser. Domain, subdomain, port, Safari, dan ikon aplikasi di Layar Utama boleh mempunyai storan yang berasingan. Gunakan backup Web untuk memindahkan data antara origin atau peranti. Backup Web ini berbeza daripada backup native Android/iOS.

## 4. Pasang di iPhone melalui Safari

1. Buka URL HTTPS dalam Safari sebenar. Jangan gunakan pratinjau dalam aplikasi chat.
2. Ketuk **Bagikan**.
3. Pilih **Tambahkan ke Layar Utama** / **Add to Home Screen**.
4. Aktifkan **Open as Web App** jika pilihan itu muncul, kemudian ketuk **Tambah**.
5. Buka Amanah Kas daripada ikon yang baru dibuat.
6. Pergi ke **Pengaturan** dan tunggu status offline siap sebelum mencuba tanpa internet.

Safari perlu membuka URL yang sama setiap kali. Jika data tidak muncul selepas pemasangan, pulihkan backup Web daripada **Pengaturan → Backup & pemulihan**.

## 5. Uji kamera QR pada iPhone

Aplikasi menghasilkan gambar QR secara lokal. Untuk menguji penggunaannya:

1. Simpan atau paparkan QR daripada halaman **Pengaturan**.
2. Buka aplikasi Kamera iPhone atau pembaca QR pada peranti lain.
3. Imbas QR dalam keadaan terang dan pastikan kandungannya sama dengan `Isi QR`.
4. Uji juga QR daripada skrin peranti yang berbeza, kerana kamera tidak boleh mengimbas skrin yang sama dengan mudah.

## 6. Kemas kini aplikasi

Selepas mengubah fail shell, naikkan versi cache dalam `sw.js`, contohnya daripada `amanah-kas-shell-v4` ke `amanah-kas-shell-v5`, kemudian upload semula semua aset. Tutup semua tab/ikon Amanah Kas dan buka semula untuk menerima shell baharu.

Service worker memasang aset dengan `cache: 'reload'`, jadi fail yang dimuat naik semasa install sentiasa diambil terus dari pelayan dan tidak boleh tertahan oleh cache CDN lama. Pendaftaran pula menggunakan `updateViaCache: 'none'`, dan `_headers`/`vercel.json` memastikan `sw.js` sendiri sentiasa diambil semula.

Jangan menghapus data browser semasa mengemas kini. Sediakan backup sebelum deployment baharu.

## Batasan penggunaan

- Data disimpan lokal pada browser/peranti; tiada login atau sinkronisasi automatik.
- Fail backup disulitkan dengan kata laluan yang dipilih pengguna. Kata laluan yang terlupa tidak dapat dipulihkan.
- Backup Web hanya untuk aplikasi Web v1 dan tidak serasi dengan backup native Android/iOS.
- Ujian browser localhost tidak menggantikan ujian Safari dan kamera pada iPhone sebenar.
