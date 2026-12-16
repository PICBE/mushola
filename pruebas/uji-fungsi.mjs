// Uji fungsi aplikasi setelah perbaikan SW: navigasi tab, data tersimpan, status offline.
// Jalankan: node pruebas/uji-fungsi.mjs [baseUrl]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const puppeteer = require('/tmp/t/node_modules/puppeteer-core');
const BASE = process.argv[2] || 'http://127.0.0.1:8791/';
const EXE = '/opt/hefesto/navegador/chromium-1259/chrome-linux-arm64/chrome';

const browser = await puppeteer.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(BASE, { waitUntil: 'load' });
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await new Promise(r => setTimeout(r, 600));

const hasil = {};

// 1. Status offline yang dilaporkan aplikasi
hasil.offlineStatus = await page.evaluate(() => {
  const el = document.getElementById('offlineStatus');
  return el ? el.textContent.trim() : 'elemen tidak ada';
});

// 2. Navigasi tiap tab (hash routing) tetap membuka panel yang benar
const tabs = [['ringkasan', 'Ringkasan'], ['transaksi', 'Transaksi'], ['laporan', 'Laporan'], ['kegiatan', 'Kegiatan'], ['pengaturan', 'Pengaturan']];
hasil.tab = {};
for (const [hash, nama] of tabs) {
  await page.evaluate(h => { location.hash = '#' + h; }, hash);
  await new Promise(r => setTimeout(r, 250));
  hasil.tab[hash] = await page.evaluate(() => {
    const aktif = document.querySelector('.view.active, [data-view].active, main section:not([hidden])');
    const teks = document.body.innerText.length;
    return { hash: location.hash, panjang: teks, judulAktif: aktif ? (aktif.id || aktif.className) : null };
  });
}

// 3. Data pengguna tersimpan di localStorage (bukan dihapus oleh SW baru)
await page.evaluate(() => {
  localStorage.setItem('amanah-kas-web-v1', JSON.stringify({
    v: 1, saldoAwal: 100000, transaksi: [], kegiatan: [], meta: { nama: 'Uji Audit' }
  }));
});
await page.reload({ waitUntil: 'load' });
await new Promise(r => setTimeout(r, 500));
hasil.dataTersimpan = await page.evaluate(() => {
  const raw = localStorage.getItem('amanah-kas-web-v1');
  return { ada: !!raw, panjang: raw ? raw.length : 0, nama: raw ? (JSON.parse(raw).meta || {}).nama : null };
});

// 4. Offline: muat ulang + tiap tab masih bisa dibuka
await page.setOfflineMode(true);
let off = {};
try {
  await page.reload({ waitUntil: 'load', timeout: 12000 });
  off.muatUlang = 'ok';
  off.judul = await page.title();
  off.dataMasihAda = await page.evaluate(() => !!localStorage.getItem('amanah-kas-web-v1'));
  off.tabOffline = {};
  for (const [hash] of tabs) {
    await page.evaluate(h => { location.hash = '#' + h; }, hash);
    await new Promise(r => setTimeout(r, 200));
    off.tabOffline[hash] = await page.evaluate(() => document.body.innerText.length > 100);
  }
} catch (e) { off.muatUlang = 'GAGAL: ' + e.message; }
hasil.offline = off;
await page.setOfflineMode(false);

hasil.errorKonsol = errors;
console.log(JSON.stringify(hasil, null, 2));
await browser.close();
