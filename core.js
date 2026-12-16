/* Amanah Kas Web data contract. Monetary amounts are whole rupiah. */
(function (root) {
  'use strict';
  const KEY = 'amanah-kas-web-v1';
  const CATEGORIES = { income: ['Infaq', 'Sedekah', 'Donasi', 'Saldo awal', 'Lainnya'], expense: ['Operasional', 'Listrik & air', 'Kebersihan', 'Kegiatan', 'Pembangunan', 'Lainnya'] };
  const fresh = () => ({ version: 1, profile: { name: 'Mushola Anda', address: '', contact: '', whatsapp: '', logo: '' }, committee: [], transactions: [], events: [], qr: { label: '', payload: '' }, lastBackup: '' });
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function str(s, max = 2000) { return typeof s === 'string' && s.length <= max; }
  function day(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && s >= '1900-01-01' && s <= '9999-12-31' && !Number.isNaN(Date.parse(s + 'T12:00:00Z')) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s; }
  function amount(n) { return Number.isSafeInteger(n) && n > 0 && n <= 1000000000000; }
  // Build wa.me URLs only from a validated phone number; reject arbitrary destinations.
  function whatsapp(input) {
    if (typeof input !== 'string') return '';
    let s = input.trim();
    if (!s) return '';
    const link = s.match(/^(?:https:\/\/)?wa\.me\/(\d+)\/?$/i);
    if (link) s = link[1];
    if (!/^\+?[\d ()-]+$/.test(s)) return '';
    let n = s.replace(/[^0-9]/g, '');
    if (n.startsWith('0')) n = '62' + n.slice(1);
    else if (n.startsWith('8')) n = '62' + n;
    return /^[1-9]\d{9,14}$/.test(n) ? 'https://wa.me/' + n : '';
  }
  function validate(data) {
    assert(data && data.version === 1, 'Format backup Web tidak didukung. Backup Android/iOS native berbeda.');
    const p = data.profile;
    assert(p && str(p.name, 150) && p.name.trim() && str(p.address, 1000) && str(p.contact, 100) && str(p.whatsapp === undefined ? '' : p.whatsapp, 100), 'Profil tidak valid.');
    const wa = p.whatsapp || '';
    assert(!wa || whatsapp(wa), 'WhatsApp mushola tidak valid.');
    const committee = data.committee === undefined ? [] : data.committee;
    assert(Array.isArray(committee) && committee.length <= 500, 'Daftar pengurus tidak valid (maksimal 500).');
    const memberIds = new Set();
    committee.forEach(m => {
      assert(m && str(m.id, 100) && m.id && !memberIds.has(m.id), 'ID pengurus tidak valid/duplikat.'); memberIds.add(m.id);
      assert(str(m.name, 150) && m.name.trim() && str(m.role, 100) && m.role.trim() && str(m.address, 1000) && str(m.phone, 100) && (!m.phone || whatsapp(m.phone)), 'Data pengurus tidak valid.');
    });
    assert(str(p.logo, 800000) && (!p.logo || /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.logo)), 'Logo tidak valid.');
    assert(Array.isArray(data.transactions) && data.transactions.length <= 50000, 'Daftar transaksi tidak valid.');
    let total = 0;
    const ids = new Set();
    data.transactions.forEach(t => {
      assert(t && str(t.id, 100) && t.id && !ids.has(t.id), 'ID transaksi tidak valid/duplikat.'); ids.add(t.id);
      assert(['income', 'expense'].includes(t.type) && amount(t.amount) && day(t.date), 'Nominal atau tanggal transaksi tidak valid.');
      assert(str(t.category, 100) && t.category.trim() && str(t.party, 250) && str(t.note), 'Keterangan transaksi tidak valid.');
      total += t.amount; assert(Number.isSafeInteger(total), 'Jumlah nominal melampaui batas aman.');
    });
    assert(Array.isArray(data.events) && data.events.length <= 10000, 'Daftar kegiatan tidak valid.');
    ids.clear();
    data.events.forEach(e => {
      assert(e && str(e.id, 100) && e.id && !ids.has(e.id), 'ID kegiatan tidak valid/duplikat.'); ids.add(e.id);
      assert(str(e.title, 150) && e.title.trim() && day(e.date) && str(e.time, 5) && (!e.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)) && str(e.note), 'Kegiatan tidak valid.');
    });
    assert(data.qr && str(data.qr.label, 150) && str(data.qr.payload, 1500), 'Data QR tidak valid.');
    assert(str(data.lastBackup, 100) && (!data.lastBackup || !Number.isNaN(Date.parse(data.lastBackup))), 'Waktu backup tidak valid.');
    // Whitelist properties; never merge untrusted JSON into application objects.
    return { version: 1, profile: { name: p.name, address: p.address, contact: p.contact, whatsapp: wa, logo: p.logo }, committee: committee.map(m => ({ id:m.id, name:m.name, role:m.role, address:m.address, phone:m.phone })), transactions: data.transactions.map(t => ({ id:t.id, type:t.type, amount:t.amount, date:t.date, category:t.category, party:t.party, note:t.note })), events: data.events.map(e => ({ id:e.id, title:e.title, date:e.date, time:e.time, note:e.note })), qr: { label:data.qr.label, payload:data.qr.payload }, lastBackup:data.lastBackup };
  }
  const totals = rows => rows.reduce((s, t) => { s[t.type] += t.amount; s.balance += (t.type === 'income' ? 1 : -1) * t.amount; return s; }, { income: 0, expense: 0, balance: 0 });
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'"', "'":'&#39;' }[c]));
  function localDay(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
  function period(kind, from, to, now = new Date()) {
    const y = now.getFullYear(), m = now.getMonth();
    if (kind === 'all') return ['', ''];
    if (kind === 'custom') { assert(day(from) && day(to) && from <= to, 'Rentang tanggal tidak valid.'); return [from, to]; }
    if (kind === 'year') return [`${y}-01-01`, `${y}-12-31`];
    const month = kind === 'lastmonth' ? m - 1 : m;
    return [localDay(new Date(y, month, 1)), localDay(new Date(y, month + 1, 0))];
  }
  const between = (rows, from, to) => rows.filter(t => (!from || t.date >= from) && (!to || t.date <= to));
  const b64 = bytes => { let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s); };
  const unb64 = s => { assert(typeof s === 'string' && /^[A-Za-z0-9+/]*={0,2}$/.test(s), 'Backup rusak.'); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function derive(password, salt, usage) {
    assert(root.crypto && root.crypto.subtle, 'Enkripsi memerlukan HTTPS atau localhost.');
    assert(typeof password === 'string' && password.length >= 8, 'Kata sandi minimal 8 karakter.');
    const key = await root.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return root.crypto.subtle.deriveKey({ name:'PBKDF2', salt, iterations:310000, hash:'SHA-256' }, key, { name:'AES-GCM', length:256 }, false, [usage]);
  }
  async function encrypt(data, password) {
    const clean = validate(data), salt = root.crypto.getRandomValues(new Uint8Array(16)), iv = root.crypto.getRandomValues(new Uint8Array(12));
    const key = await derive(password, salt, 'encrypt');
    const ciphertext = await root.crypto.subtle.encrypt({ name:'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(clean)));
    return JSON.stringify({ format:'amanah-web', version:1, kdf:'PBKDF2-SHA256', iterations:310000, salt:b64(salt), iv:b64(iv), ciphertext:b64(new Uint8Array(ciphertext)) });
  }
  async function decrypt(text, password) {
    assert(typeof text === 'string' && text.length <= 12000000, 'File backup terlalu besar.');
    let box; try { box = JSON.parse(text); } catch { throw new Error('File backup tidak valid.'); }
    assert(box && box.format === 'amanah-web' && box.version === 1 && box.kdf === 'PBKDF2-SHA256' && box.iterations === 310000, 'Bukan backup Amanah Kas Web v1. Backup native tidak kompatibel.');
    const salt = unb64(box.salt), iv = unb64(box.iv), bytes = unb64(box.ciphertext);
    assert(salt.length === 16 && iv.length === 12 && bytes.length >= 16, 'Backup rusak.');
    const key = await derive(password, salt, 'decrypt');
    let plain; try { plain = await root.crypto.subtle.decrypt({ name:'AES-GCM', iv }, key, bytes); } catch { throw new Error('Kata sandi salah atau file backup rusak. Data lama tidak diubah.'); }
    return validate(JSON.parse(new TextDecoder().decode(plain)));
  }
  const api = { KEY, CATEGORIES, fresh, validate, whatsapp, day, amount, totals, esc, localDay, period, between, encrypt, decrypt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AmanahCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
