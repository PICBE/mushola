/* Increment CACHE for every release that changes a shell file. Never cache user data. */
'use strict';
const CACHE = 'amanah-kas-shell-v6';
const SCOPE = self.registration.scope;
const SHELL = ['./', './index.html', './styles.css', './core.js', './vendor/qrcode.js', './app.js', './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
const urls = new Set(SHELL.map(p => new URL(p, SCOPE).href));
const INDEX_KEY = new URL('index.html', SCOPE).href;

// Bangun cache shell sekali, dengan dua pengaman:
// 1) fetch cache:'reload' melewati cache HTTP/CDN, jadi shell baru tidak pernah terisi berkas basi.
// 2) respons hasil redirect (Cloudflare mengalihkan /index.html -> 307 ke /) disimpan ulang
//    sebagai Response bersih. Tanpa normalisasi ini flag `redirected` ikut tersimpan dan Chrome
//    menolak respons tersebut untuk permintaan navigasi (redirect mode "manual"), sehingga
//    aplikasi gagal dibuka offline dengan net::ERR_FAILED.
async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(SHELL.map(async p => {
    const href = new URL(p, SCOPE).href;
    const res = await fetch(new Request(href, { cache: 'reload' }));
    if (!res.ok) throw new Error('Precache gagal: ' + href + ' (' + res.status + ')');
    const body = await res.blob();
    await cache.put(href, new Response(body, {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': res.headers.get('Content-Type') || body.type || 'application/octet-stream' }
    }));
  }));
}

self.addEventListener('install', event => {
  // Aset yang hilang membatalkan instalasi, bukan mengklaim siap offline.
  // Tidak memakai skipWaiting: tab lama tetap memakai shell lama yang konsisten sampai ditutup.
  event.waitUntil(precache());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Hanya menghapus cache milik aplikasi ini; cache lain di origin yang sama tidak disentuh.
    for (const key of await caches.keys()) if (key.startsWith('amanah-kas-shell-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function shellResponse(fallbackHref) {
  const cache = await caches.open(CACHE);
  return (await cache.match(INDEX_KEY)) || (fallbackHref ? await cache.match(fallbackHref) : undefined);
}

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  // Hanya GET pada origin sendiri. Permintaan API/data dinamis (termasuk wa.me) tidak disentuh.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Navigasi (termasuk rute hash, ?v=1, dan refresh) selalu dilayani shell dari cache:
    // atomik, tidak pernah setengah versi. Jika jaringan gagal, fallback ke cache, bukan 404.
    event.respondWith((async () => {
      const cached = await shellResponse(new URL('./', SCOPE).href);
      if (cached) return cached;
      try { return await fetch(request); }
      catch { return new Response('Aplikasi belum siap offline. Sambungkan internet dan muat ulang sekali.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
    })());
  } else if (urls.has(url.href)) {
    // Aset shell: cache-first, tanpa menambah entri baru (mencegah cache poisoning/bercampur versi).
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
