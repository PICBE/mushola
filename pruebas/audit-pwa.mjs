// Audit PWA nyata di Chromium: cek precache SW, isi cache, navigasi offline, dan fallback.
// Jalankan: node pruebas/audit-pwa.mjs <baseUrl>
// Memerlukan puppeteer-core (dipasang di luar proyek) + chromium Hefesto.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const puppeteer = require('/tmp/t/node_modules/puppeteer-core');

const BASE = process.argv[2] || 'https://mushola.qiqinas.workers.dev/';
const EXE = '/opt/hefesto/navegador/chromium-1259/chrome-linux-arm64/chrome';

const log = (...a) => console.log(...a);

const browser = await puppeteer.launch({
  executablePath: EXE,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const page = await browser.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

// 1. Kunjungan online pertama: SW harus terpasang dan cache terisi.
await page.goto(BASE, { waitUntil: 'load' });
const swInfo = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return { sopan: false };
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return { terdaftar: false };
  await navigator.serviceWorker.ready;
  const keys = await caches.keys();
  const isi = {};
  for (const k of keys) {
    const c = await caches.open(k);
    isi[k] = (await c.keys()).map(r => {
      const u = new URL(r.url);
      return u.pathname + (u.search || '') + ' redirectMode=' + (r.redirect || 'follow');
    });
  }
  return {
    terdaftar: true,
    scope: reg.scope,
    aktif: reg.active ? reg.active.state : null,
    menunggu: reg.waiting ? reg.waiting.scriptURL : null,
    dikendalikan: !!navigator.serviceWorker.controller,
    keys, isi,
  };
});
log('== 1. STATUS SERVICE WORKER ==');
log(JSON.stringify(swInfo, null, 2));

// 2. Isi response untuk kunci index.html di cache (apakah HTML asli atau kosong/opaque)
const cacheDetail = await page.evaluate(async () => {
  const out = [];
  for (const k of await caches.keys()) {
    const c = await caches.open(k);
    for (const req of await c.keys()) {
      const res = await c.match(req);
      const info = { cache: k, url: new URL(req.url).pathname, status: res ? res.status : null,
        type: res ? res.type : null, redirected: res ? res.redirected : null,
        ctype: res ? res.headers.get('content-type') : null, panjang: null };
      if (res) { try { info.panjang = (await res.clone().text()).length; } catch { info.panjang = 'tidak terbaca'; } }
      out.push(info);
    }
  }
  return out;
});
log('\n== 2. ISI CACHE (status/panjang body) ==');
for (const e of cacheDetail) log(`${e.cache.padEnd(22)} ${String(e.url).padEnd(34)} status=${e.status} type=${e.type} redirected=${e.redirected} len=${e.panjang} ${e.ctype || ''}`);

// 3. Status offline yang dilaporkan aplikasi sendiri
const statusAplikasi = await page.evaluate(() => {
  const el = document.querySelector('[data-offline], #offline-status, .status-offline');
  const teks = document.body.innerText;
  return { elemen: el ? el.textContent.trim() : null, menyebutSiapOffline: /siap offline/i.test(teks) };
});
log('\n== 3. STATUS OFFLINE DI APLIKASI ==', JSON.stringify(statusAplikasi));

// 4. Uji navigasi OFFLINE (bukan hanya "SW terdaftar")
await page.setOfflineMode(true);
let offlineNav = { berhasil: false };
try {
  const resp = await page.reload({ waitUntil: 'load', timeout: 15000 });
  const teks = await page.evaluate(() => ({ judul: document.title, isi: document.body.innerText.slice(0, 120) }));
  offlineNav = { berhasil: true, status: resp ? resp.status() : null, fromCache: resp ? resp.fromCache() : null, ...teks };
} catch (e) {
  offlineNav = { berhasil: false, galat: e.message };
}
log('\n== 4. MUAT ULANG SAAT OFFLINE ==');
log(JSON.stringify(offlineNav, null, 2));

// 5. Navigasi offline ke URL dengan query (kasus /?v=1 yang dipakai sebagian browser)
let offlineQuery = { berhasil: false };
try {
  await page.goto(BASE + '?v=1', { waitUntil: 'load', timeout: 15000 });
  offlineQuery = { berhasil: true, judul: await page.title() };
} catch (e) { offlineQuery = { berhasil: false, galat: e.message }; }
log('\n== 5. NAVIGASI OFFLINE /?v=1 ==', JSON.stringify(offlineQuery));

await page.setOfflineMode(false);
log('\n== 6. ERROR KONSOL ==', errors.length ? errors : 'tidak ada');
await browser.close();
