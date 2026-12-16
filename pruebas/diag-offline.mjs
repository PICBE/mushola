// Diagnosis: mengapa navigasi offline gagal. Mencatat redirect-mode request, error SW, dan respons cache.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const puppeteer = require('/tmp/t/node_modules/puppeteer-core');
const BASE = process.argv[2] || 'https://mushola.qiqinas.workers.dev/';
const EXE = '/opt/hefesto/navegador/chromium-1259/chrome-linux-arm64/chrome';

const browser = await puppeteer.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.on('requestfailed', r => console.log('REQUESTFAILED', r.url(), r.failure() && r.failure().errorText, 'redirectModeOfNav?'));
page.on('console', m => console.log('KONSOL[' + m.type() + ']', m.text().slice(0, 300)));
page.on('pageerror', e => console.log('PAGEERROR', e.message));

await page.goto(BASE, { waitUntil: 'load' });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });

// Buktikan dugaan: response untuk /index.html di cache bertanda redirected=true
const bukti = await page.evaluate(async () => {
  const c = await caches.open('amanah-kas-shell-v5');
  const res = await c.match(location.origin + '/index.html');
  return { ada: !!res, redirected: res && res.redirected, status: res && res.status, url: res && res.url };
});
console.log('CACHE /index.html =', JSON.stringify(bukti));

// Coba reproduksi aturan Fetch: response redirected tidak boleh menjawab request ber-redirectMode manual
const aturan = await page.evaluate(async () => {
  const c = await caches.open('amanah-kas-shell-v5');
  const res = await c.match(location.origin + '/index.html');
  const hasil = {};
  for (const mode of ['follow', 'manual', 'error']) {
    const req = new Request(location.origin + '/', { redirect: mode });
    try {
      const r = await c.match(req) || res;
      // Simulasi yang dilakukan SW: kembalikan res apa adanya
      new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers });
      hasil[mode] = { resUrl: r.url, redirected: r.redirected };
    } catch (e) { hasil[mode] = 'THROW ' + e.message; }
  }
  return hasil;
});
console.log('UJI ATURAN =', JSON.stringify(aturan, null, 2));

await page.setOfflineMode(true);
try {
  await page.reload({ waitUntil: 'load', timeout: 12000 });
  console.log('OFFLINE RELOAD ok, judul=', await page.title());
} catch (e) { console.log('OFFLINE RELOAD GAGAL:', e.message.slice(0, 200)); }
await browser.close();
