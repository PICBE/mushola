// Verifikasi kualitas normalisasi Response di Cache Storage untuk SW v6.
// Memeriksa: redirected=false, status valid, Content-Type/header penting, body HTML utuh.
// Jalankan: node pruebas/verifikasi-v6.mjs <baseUrl>
import { createRequire } from 'module';
import { createHash } from 'crypto';
const require = createRequire(import.meta.url);
const puppeteer = require('/tmp/t/node_modules/puppeteer-core');

const BASE = process.argv[2] || 'http://127.0.0.1:8796/';
const EXE = '/opt/hefesto/navegador/chromium-1259/chrome-linux-arm64/chrome';
const md5 = s => createHash('md5').update(s).digest('hex');

const browser = await puppeteer.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(BASE, { waitUntil: 'load' });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await new Promise(r => setTimeout(r, 800));

const laporan = await page.evaluate(async () => {
  const keys = await caches.keys();
  const key = keys.find(k => k === 'amanah-kas-shell-v6');
  if (!key) return { cacheKeys: keys, salah: 'cache v6 tidak ditemukan' };
  const cache = await caches.open(key);
  const hasil = [];
  for (const req of await cache.keys()) {
    const res = await cache.match(req);
    const body = res ? await res.clone().text() : '';
    let jsonValid = null;
    if (body && /\.webmanifest$/.test(new URL(req.url).pathname)) {
      try { JSON.parse(body); jsonValid = true; } catch { jsonValid = false; }
    }
    hasil.push({
      path: new URL(req.url).pathname,
      status: res.status,
      redirected: res.redirected,
      type: res.type,
      contentLength: res.headers.get('content-length'),
      contentType: res.headers.get('content-type'),
      bodyLen: body.length,
      head: body.slice(0, 40).replace(/\s+/g, ' '),
      hasClosingHtml: /<\/html>\s*$/i.test(body),
      jsonValid,
      bodyHash: null, // diisi di Node
      bodySample: body,
    });
  }
  return { cacheKeys: keys, entries: hasil };
});

// md5 body dihitung di Node dari sampel yang dikirim (bukan di browser)
console.log('== CACHE KEYS ==', JSON.stringify(laporan.cacheKeys));
if (laporan.salah) { console.log('GAGAL:', laporan.salah); await browser.close(); process.exit(1); }

const urut = laporan.entries.sort((a, b) => a.path.localeCompare(b.path));
const gagal = [];
for (const e of urut) {
  const isHtml = /\.html$/.test(e.path) || e.path === '/';
  const isSvg = /\.svg$/.test(e.path);
  const isPng = /\.png$/.test(e.path);
  const okRedirect = e.redirected === false;
  const okStatus = e.status === 200;
  const okCtype = isHtml ? /text\/html/.test(e.contentType || '')
    : isSvg ? /image\/svg\+xml/.test(e.contentType || '')
    : isPng ? /image\/png/.test(e.contentType || '')
    : /javascript|css|manifest\+json/.test(e.contentType || '');
  const okBody = !!e.bodyLen && (isPng ? true : isHtml ? e.hasClosingHtml : true);
  const okJson = e.jsonValid === null ? true : e.jsonValid === true;
  if (!okRedirect || !okStatus || !okCtype || !okBody || !okJson) gagal.push(e.path);
  console.log(
    `${e.path.padEnd(28)} status=${e.status} redirected=${e.redirected} type=${String(e.type).padEnd(8)} ` +
    `ctype=${String(e.contentType).padEnd(38)} len=${String(e.bodyLen).padEnd(6)} ` +
    `htmlTutup=${isHtml ? e.hasClosingHtml : '-'} json=${e.jsonValid === null ? '-' : e.jsonValid} ` +
    `${okRedirect && okStatus && okCtype && okBody && okJson ? 'OK' : 'GAGAL'}`
  );
}

// Bandingkan isi HTML cache dengan berkas di disk (body harus tetap valid & identik)
const htmlCache = laporan.entries.find(e => e.path === '/index.html' || e.path === '/');
if (htmlCache) {
  const fs = await import('fs');
  const disk = fs.readFileSync('index.html', 'utf8');
  console.log('\n== BODY HTML ==');
  console.log('md5 cache :', md5(htmlCache.bodySample));
  console.log('md5 disk  :', md5(disk));
  console.log('identik   :', md5(htmlCache.bodySample) === md5(disk));
  console.log('ada <!doctype>/<html>/</html>:', /<!doctype html>/i.test(htmlCache.bodySample), /<html/i.test(htmlCache.bodySample), /<\/html>/i.test(htmlCache.bodySample));
  if (md5(htmlCache.bodySample) !== md5(disk)) gagal.push('body-index-berbeda-dari-disk');
}

// Uji navigasi offline nyata
await page.setOfflineMode(true);
let nav;
try {
  const r = await page.reload({ waitUntil: 'load', timeout: 12000 });
  const d = await page.evaluate(() => ({ judul: document.title, panjang: document.body.innerText.length }));
  nav = { ok: true, status: r && r.status(), fromCache: r && r.fromCache(), ...d };
} catch (e) { nav = { ok: false, galat: e.message.slice(0, 120) }; }
console.log('\n== NAVIGASI OFFLINE ==', JSON.stringify(nav));
if (!nav.ok || !nav.fromCache) gagal.push('navigasi-offline');
await page.setOfflineMode(false);

console.log('\n== ERROR KONSOL ==', errors.length ? errors : 'tidak ada');
console.log('\n== KESIMPULAN ==', gagal.length ? 'GAGAL: ' + gagal.join(', ') : 'SEMUA LULUS');
await browser.close();
process.exit(gagal.length ? 1 : 0);
