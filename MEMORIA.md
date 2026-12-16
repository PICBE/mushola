# MEMORIA

- 2026-02-14: Ditambah `vercel.json` di root: header no-cache untuk `sw.js` + `Service-Worker-Allowed: /`, no-cache manifest, dan rewrite SPA ke `index.html` yang mengabaikan fail beraabjad sambungan (aset shell tidak bertukar jadi HTML). Manifest projek ini bernama `manifest.webmanifest`, bukan `manifest.json`.
- 2026-02-14: Ditambah `_headers` di root untuk Netlify/Cloudflare Pages (projek tiada build step, jadi root = folder output). SENGAJA guna `max-age=0, must-revalidate` dan BUKAN `no-store` untuk `sw.js`: skrip SW dengan `no-store` ditolak semasa pendaftaran dan offline hilang.
- `sw.js` kini `amanah-kas-shell-v4`, memasang aset dengan `cache: 'reload'`; `app.js` mendaftar SW dengan `updateViaCache: 'none'`.
- 2026-02-14: Panduan deploy Vercel/Netlify/Cloudflare ada di bahagian 2 `DEPLOY-PWA.md`. PWA tanpa build step: output directory = root.
- Kaedah ujian: `python3` untuk sahkan JSON dan regex rewrite; `revisar_web` untuk kesihatan aset.
- 2026-02-14: `README.md` di root = panduan instalasi & penggunaan (Android/Chrome, menu Pengaturan, iPhone/Safari, offline, backup) + ringkasan struktur dan aturan naik versi cache. Gambar panduan: `docs/panduan-instalasi.png` (salinan daripada `adjuntos/`). URL produksi: https://mushola.qiqinas.workers.dev/ (Cloudflare Workers).
