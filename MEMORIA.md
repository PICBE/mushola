# MEMORIA

- 2026-02-14: Ditambah `vercel.json` di root: header no-cache untuk `sw.js` + `Service-Worker-Allowed: /`, no-cache manifest, dan rewrite SPA ke `index.html` yang mengabaikan fail beraabjad sambungan (aset shell tidak bertukar jadi HTML). Manifest projek ini bernama `manifest.webmanifest`, bukan `manifest.json`.
- 2026-02-14: Panduan deploy Vercel ada di bahagian 2 `DEPLOY-PWA.md`. PWA tanpa build step: output directory = root.
- Kaedah ujian: `python3` untuk sahkan JSON dan regex rewrite; `revisar_web` untuk kesihatan aset.
