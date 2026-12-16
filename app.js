/* Amanah Kas PWA: no account, telemetry or remote data service. */
(() => {
  'use strict';
  qrcode.stringToBytes = text => Array.from(new TextEncoder().encode(text));
  const C = window.AmanahCore, $ = id => document.getElementById(id), esc = C.esc;
  const money = n => new Intl.NumberFormat('id-ID', { style:'currency', currency:'IDR', maximumFractionDigits:0 }).format(n);
  const date = d => new Date(d + 'T12:00:00').toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' });
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  let state = C.fresh(), locked = false, editing = '', editingEvent = '', editingCommittee = '', hiddenBalance = false, lastFocus;
  let toastTimer;
  function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 6500); }
  function fatal(text) { const el = $('storageWarning'); el.hidden = false; el.textContent = text; }
  try { const raw = localStorage.getItem(C.KEY); if (raw) state = C.validate(JSON.parse(raw)); const key = C.KEY + '-probe'; localStorage.setItem(key,'1'); localStorage.removeItem(key); }
  catch { locked = true; fatal('Data lokal tidak dapat dibaca atau penyimpanan diblokir. Tidak ada data yang ditimpa. Jangan hapus data situs; simpan salinan dan periksa izin penyimpanan browser sebelum melanjutkan.'); }
  function commit(next) {
    if (locked) throw new Error('Penyimpanan terkunci. Muat ulang setelah masalah penyimpanan diperbaiki.');
    const clean = C.validate(next);
    try { localStorage.setItem(C.KEY, JSON.stringify(clean)); } catch { throw new Error('Gagal menyimpan: ruang perangkat penuh atau penyimpanan browser diblokir. Perubahan tidak diterapkan. Buat backup.'); }
    state = clean; render();
  }
  const copy = () => JSON.parse(JSON.stringify(state));
  function bind(id, event, fn) { $(id).addEventListener(event, async e => { try { await fn(e); } catch (err) { console.error(err); toast(err.message || 'Operasi gagal.'); } }); }
  const sorted = rows => [...rows].sort((a,b) => b.date.localeCompare(a.date));
  const empty = text => `<p class="helper-text">${esc(text)}</p>`;
  function logo() { return state.profile.logo ? `<img src="${esc(state.profile.logo)}" alt="Logo mushola">` : '☪'; }
  function renderCommittee() {
    const q = $('searchCommittee').value.toLocaleLowerCase('id-ID');
    const rows = state.committee.filter(m => `${m.name} ${m.role} ${m.address} ${m.phone}`.toLocaleLowerCase('id-ID').includes(q));
    $('committeeList').innerHTML = rows.map(m => { const wa=C.whatsapp(m.phone); return `<article class="committee-entry"><div class="committee-main"><b>${esc(m.name)}</b><span>${esc(m.role)}</span>${m.address ? `<small>${esc(m.address)}</small>` : ''}</div><div class="committee-actions">${wa ? `<a class="button secondary" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}<button class="text-btn" data-committee-edit="${esc(m.id)}">Ubah</button><button class="text-btn danger" data-committee-delete="${esc(m.id)}">Hapus</button></div></article>`; }).join('') || empty(state.committee.length ? 'Tidak ada pengurus yang cocok.' : 'Belum ada data pengurus. Tambahkan pengurus pertama.');
  }
  function navigate(page, updateHash = true) {
    if (!['ringkasan','transaksi','laporan','kegiatan','pengaturan'].includes(page)) page = 'ringkasan';
    document.querySelectorAll('.page').forEach(el => el.classList.toggle('active', el.id === 'page-' + page));
    document.querySelectorAll('[data-page]').forEach(el => el.classList.toggle('active', el.dataset.page === page));
    $('pageTitle').textContent = ({ringkasan:'Ringkasan',transaksi:'Transaksi',laporan:'Laporan',kegiatan:'Kegiatan',pengaturan:'Pengaturan'})[page];
    $('sideNav').closest('.sidebar').classList.remove('open');
    if (updateHash) history.replaceState(null, '', '#' + page);
    if (page === 'laporan') renderReport();
  }
  document.querySelectorAll('[data-page],[data-goto]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.page || el.dataset.goto)));
  window.addEventListener('hashchange', () => navigate(location.hash.slice(1), false));
  bind('menuToggle','click',() => document.querySelector('.sidebar').classList.toggle('open'));
  function row(t, controls = false) {
    return `<tr><td>${esc(date(t.date))}</td><td><b>${esc(t.party || t.note || t.category)}</b>${t.note && t.party ? `<br>${esc(t.note)}` : ''}</td><td>${esc(t.category)}</td><td><span class="type-badge ${t.type}">${t.type === 'income' ? 'Masuk' : 'Keluar'}</span></td><td class="align-right">${esc(money(t.amount))}</td>${controls ? `<td><button class="text-btn" data-edit="${esc(t.id)}" aria-label="Ubah transaksi">Ubah</button><button class="row-action" data-delete="${esc(t.id)}" aria-label="Hapus transaksi">×</button></td>` : ''}</tr>`;
  }
  function renderTransactions() {
    const q = $('searchTransactions').value.toLocaleLowerCase('id-ID'), type = $('typeFilter').value;
    const rows = C.between(sorted(state.transactions),$('fromDate').value,$('toDate').value).filter(t => (type === 'all' || t.type === type) && `${t.party} ${t.note} ${t.category}`.toLocaleLowerCase('id-ID').includes(q));
    $('transactionRows').innerHTML = rows.map(t => row(t, true)).join('');
    $('transactionEmpty').style.display = rows.length ? 'none' : 'block';
  }
  function renderReport() {
    try {
      const [from,to] = C.period($('reportPeriod').value,$('reportFrom').value,$('reportTo').value);
      const rows = C.between(sorted(state.transactions).reverse(),from,to), sum = C.totals(rows);
      const opening = from ? C.totals(state.transactions.filter(t => t.date < from)).balance : 0;
      $('reportPreview').innerHTML = `<div class="report-head"><div class="report-logo">${logo()}</div><div><h2>${esc(state.profile.name)}</h2><p>${esc(state.profile.address)}</p><small>${esc(state.profile.contact)}</small></div></div><div class="report-title"><h3>Laporan Kas</h3><p>${from ? esc(date(from) + ' – ' + date(to)) : 'Semua transaksi'}</p></div><div class="report-stats">${[['Saldo awal',opening],['Pemasukan',sum.income],['Pengeluaran',sum.expense],['Saldo akhir',opening+sum.balance]].map(([title,n]) => `<div class="report-stat"><span>${title}</span><b>${esc(money(n))}</b></div>`).join('')}</div><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Jenis</th><th class="align-right">Nominal</th></tr></thead><tbody>${rows.map(t => row(t)).join('') || '<tr><td colspan="5">Tidak ada transaksi dalam periode ini.</td></tr>'}</tbody></table><div class="report-footer"><span>Amanah Kas · ${rows.length} transaksi</span><span>Dicetak ${esc(new Date().toLocaleString('id-ID'))}</span></div>`;
    } catch (err) { $('reportPreview').textContent = err.message; }
  }
  function renderEvents() {
    const events = [...state.events].sort((a,b) => (a.date + a.time).localeCompare(b.date + b.time));
    const badge = e => `<div class="event-date"><b>${Number(e.date.slice(8))}</b>${esc(new Date(e.date+'T12:00:00').toLocaleDateString('id-ID',{month:'short'}))}</div>`;
    $('upcomingEvents').innerHTML = events.filter(e => e.date >= C.localDay()).slice(0,3).map(e => `<div class="event-mini">${badge(e)}<div><b>${esc(e.title)}</b><small>${esc(date(e.date))} ${esc(e.time)}</small></div></div>`).join('') || empty('Belum ada kegiatan mendatang.');
    $('eventCards').innerHTML = events.map(e => `<article class="panel event-card"><div class="event-card-top">${badge(e)}<div><h3>${esc(e.title)}</h3><span class="event-tag">${esc(date(e.date))} ${esc(e.time)}</span><p>${esc(e.note)}</p></div></div><div class="event-actions"><button data-event-edit="${esc(e.id)}">Ubah</button><button class="delete-event" data-event-delete="${esc(e.id)}">Hapus</button></div></article>`).join('') || empty('Belum ada kegiatan. Tambahkan jadwal pertama.');
  }
  function render() {
    $('sideMosque').textContent = $('welcomeName').textContent = state.profile.name;
    $('welcomeAddress').textContent = state.profile.address || 'Alamat mushola belum diisi.';
    const mosqueWa=C.whatsapp(state.profile.whatsapp); $('welcomeContact').innerHTML = mosqueWa ? `<a class="whatsapp-link" href="${esc(mosqueWa)}" target="_blank" rel="noopener noreferrer">WhatsApp mushola ↗</a>` : (state.profile.contact ? `<span>${esc(state.profile.contact)}</span>` : '');
    ['welcomeLogo','logoPreview'].forEach(id => $(id).innerHTML = logo());
    $('totalBalance').textContent = hiddenBalance ? '••••••' : money(C.totals(state.transactions).balance);
    const [from,to] = C.period('month'), monthly = C.totals(C.between(state.transactions,from,to));
    $('monthIncome').textContent = money(monthly.income); $('monthExpense').textContent = money(monthly.expense);
    $('recentTransactions').innerHTML = sorted(state.transactions).slice(0,5).map(t => `<div class="transaction-item"><span class="transaction-avatar ${t.type}">${t.type === 'income' ? '↙' : '↗'}</span><div><div class="transaction-title">${esc(t.party || t.note || t.category)}</div><div class="transaction-sub">${esc(date(t.date))} · ${esc(t.category)}</div></div><div class="transaction-value ${t.type}">${t.type === 'income' ? '+' : '−'}${esc(money(t.amount))}</div></div>`).join('') || empty('Belum ada transaksi. Mulai catat pemasukan atau pengeluaran.');
    const form = $('profileForm'); ['name','address','contact'].forEach(k => form.elements[k].value = state.profile[k]); form.elements.whatsapp.value = state.profile.whatsapp || '';
    renderCommittee();
    $('qrForm').elements.label.value = state.qr.label; $('qrForm').elements.payload.value = state.qr.payload;
    $('lastBackup').textContent = state.lastBackup ? new Date(state.lastBackup).toLocaleString('id-ID') : 'Belum pernah';
    $('backupStatus').textContent = state.lastBackup ? 'Backup terakhir dibuat: ' + new Date(state.lastBackup).toLocaleDateString('id-ID') + '. Pastikan file sudah tersimpan.' : 'Buat backup berkala untuk berjaga-jaga.';
    renderTransactions(); renderEvents(); renderReport();
    try { renderQr(state.qr.payload); } catch { $('qrResult').classList.add('hidden'); }
  }
  bind('toggleBalance','click',() => { hiddenBalance = !hiddenBalance; $('toggleBalance').textContent = hiddenBalance ? 'Tampilkan' : 'Sembunyikan'; render(); });
  ['searchTransactions','typeFilter','fromDate','toDate'].forEach(id => bind(id,'input',renderTransactions));
  function showModal(id) { lastFocus = document.activeElement; $(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; setTimeout(() => $(id).querySelector('input:not([type=hidden]),button').focus(), 0); }
  function closeModal(id) { $(id).classList.add('hidden'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  function categories(type, chosen) {
    const list = [...C.CATEGORIES[type]]; if (chosen && !list.includes(chosen)) list.push(chosen);
    $('transactionForm').elements.category.innerHTML = list.map(s => `<option>${esc(s)}</option>`).join('');
    if (chosen) $('transactionForm').elements.category.value = chosen;
    document.querySelectorAll('[data-txtype]').forEach(b => b.classList.toggle('selected', b.dataset.txtype === type));
    $('transactionForm').elements.type.value = type;
  }
  function openTransaction(id = '') {
    editing = id; const t = state.transactions.find(t => t.id === id), f = $('transactionForm'); f.reset();
    categories(t ? t.type : 'income',t && t.category);
    ['amount','date','party','note'].forEach(k => f.elements[k].value = t ? t[k] : (k === 'date' ? C.localDay() : ''));
    $('modalTitle').textContent = t ? 'Ubah transaksi' : 'Catat transaksi'; showModal('modalBackdrop');
  }
  ['quickAdd','addTransaction'].forEach(id => bind(id,'click',() => openTransaction()));
  ['closeModal','cancelModal'].forEach(id => bind(id,'click',() => closeModal('modalBackdrop')));
  document.querySelectorAll('[data-txtype]').forEach(b => b.addEventListener('click',() => categories(b.dataset.txtype)));
  bind('transactionForm','submit',e => {
    e.preventDefault(); const f = e.currentTarget.elements;
    const t = { id:editing || uid(), type:f.type.value, amount:Number(f.amount.value), date:f.date.value, category:f.category.value, party:f.party.value.trim(), note:f.note.value.trim() };
    if (!C.amount(t.amount)) throw new Error('Nominal harus rupiah bulat, positif, maksimal Rp1 triliun.');
    const next = copy(), index = next.transactions.findIndex(x => x.id === t.id);
    if (index < 0) next.transactions.push(t); else next.transactions[index] = t;
    commit(next); closeModal('modalBackdrop'); toast('Transaksi tersimpan di perangkat.');
  });
  bind('transactionRows','click',e => {
    const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
    if (edit) openTransaction(edit.dataset.edit);
    if (del && confirm('Hapus transaksi ini? Tindakan ini mengubah saldo kas.')) { const next = copy(); next.transactions = next.transactions.filter(t => t.id !== del.dataset.delete); commit(next); toast('Transaksi dihapus.'); }
  });
  bind('profileForm','submit',e => { e.preventDefault(); const next = copy(), f = e.currentTarget.elements; ['name','address','contact'].forEach(k => next.profile[k] = f[k].value.trim()); const wa=f.whatsapp.value.trim(); if (wa && !C.whatsapp(wa)) throw new Error('Nomor WhatsApp tidak valid. Gunakan format 08xx atau +62xx.'); next.profile.whatsapp = wa ? C.whatsapp(wa) : ''; commit(next); toast('Profil tersimpan.'); });
  bind('logoInput','change',async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      if (!['image/png','image/jpeg'].includes(file.type) || file.size > 5000000) throw new Error('Gunakan PNG/JPEG maksimal 5 MB.');
      const url = URL.createObjectURL(file), img = new Image();
      try { await new Promise((resolve,reject) => { img.onload = resolve; img.onerror = () => reject(new Error('Gambar tidak dapat dibaca.')); img.src = url; }); }
      finally { URL.revokeObjectURL(url); }
      const scale = Math.min(1, 480 / Math.max(img.width,img.height)), canvas = document.createElement('canvas'); canvas.width = Math.max(1,Math.round(img.width*scale)); canvas.height = Math.max(1,Math.round(img.height*scale));
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const next = copy(); next.profile.logo = canvas.toDataURL('image/jpeg',.85); commit(next); toast('Logo tersimpan.');
    } finally { e.target.value = ''; }
  });
  bind('removeLogo','click',() => { const next = copy(); next.profile.logo = ''; commit(next); toast('Logo dihapus.'); });
  bind('searchCommittee','input',renderCommittee);
  function openCommittee(id='') { editingCommittee=id; const m=state.committee.find(x=>x.id===id), f=$('committeeForm'); f.reset(); ['name','role','address','phone'].forEach(k=>f.elements[k].value=m ? m[k] : ''); $('committeeModalTitle').textContent=m ? 'Ubah pengurus' : 'Tambah pengurus'; showModal('committeeBackdrop'); }
  bind('addCommittee','click',()=>openCommittee());
  ['closeCommittee','cancelCommittee'].forEach(id=>bind(id,'click',()=>closeModal('committeeBackdrop')));
  bind('committeeForm','submit',e=>{ e.preventDefault(); const f=e.currentTarget.elements, phone=f.phone.value.trim(); if(phone && !C.whatsapp(phone)) throw new Error('Nomor WhatsApp tidak valid. Gunakan format 08xx atau +62xx.'); const item={id:editingCommittee||uid(),name:f.name.value.trim(),role:f.role.value.trim(),address:f.address.value.trim(),phone:phone?C.whatsapp(phone):''}; const next=copy(),i=next.committee.findIndex(x=>x.id===item.id); if(i<0) next.committee.push(item); else next.committee[i]=item; commit(next); closeModal('committeeBackdrop'); toast('Data pengurus tersimpan.'); });
  bind('committeeList','click',e=>{ const edit=e.target.closest('[data-committee-edit]'),del=e.target.closest('[data-committee-delete]'); if(edit) openCommittee(edit.dataset.committeeEdit); if(del && confirm('Hapus data pengurus ini?')) { const next=copy(); next.committee=next.committee.filter(m=>m.id!==del.dataset.committeeDelete); commit(next); toast('Data pengurus dihapus.'); } });
  function renderQr(payload) {
    $('qrResult').classList.toggle('hidden',!payload); if (!payload) return;
    const code = qrcode(0,'M'); code.addData(payload,'Byte'); code.make();
    const count = code.getModuleCount(), cell = Math.max(3,Math.floor(480/(count+8))), canvas = $('qrCanvas'); canvas.width = canvas.height = (count+8)*cell;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.fillStyle = '#000';
    for (let r=0;r<count;r++) for (let c=0;c<count;c++) if(code.isDark(r,c)) ctx.fillRect((c+4)*cell,(r+4)*cell,cell,cell);
    $('qrLabelText').textContent = state.qr.label;
  }
  bind('qrForm','submit',e => {
    e.preventDefault(); const next = copy(); next.qr = { label:e.currentTarget.elements.label.value.trim(), payload:e.currentTarget.elements.payload.value.trim() };
    if (!next.qr.payload) throw new Error('Isi QR tidak boleh kosong.');
    if (new TextEncoder().encode(next.qr.payload).length > 1500) throw new Error('Isi QR terlalu panjang (maksimal 1500 byte).');
    renderQr(next.qr.payload); commit(next); toast('QR dibuat secara lokal. Uji pindai sebelum digunakan.');
  });
  function download(blob, name) {
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),60000);
  }
  bind('downloadQr','click',() => new Promise((resolve,reject) => $('qrCanvas').toBlob(blob => { if (blob) { download(blob,'Amanah-QR.png'); toast('Periksa Unduhan/Files untuk menyimpan QR.'); resolve(); } else reject(new Error('Gagal membuat gambar.')); },'image/png')));
  bind('reportPeriod','change',() => { $('customDates').classList.toggle('hidden',$('reportPeriod').value !== 'custom'); renderReport(); });
  bind('refreshReport','click',renderReport);
  bind('exportPdf','click',() => { C.period($('reportPeriod').value,$('reportFrom').value,$('reportTo').value); renderReport(); window.print(); });
  function openEvent(id = '') {
    editingEvent = id; const e = state.events.find(x => x.id === id), f = $('eventForm'); f.reset();
    ['title','date','time','note'].forEach(k => f.elements[k].value = e ? e[k] : (k === 'date' ? C.localDay() : ''));
    $('eventModalTitle').textContent = e ? 'Ubah kegiatan' : 'Tambah kegiatan'; showModal('eventBackdrop');
  }
  bind('addEvent','click',() => openEvent());
  ['closeEvent','cancelEvent'].forEach(id => bind(id,'click',() => closeModal('eventBackdrop')));
  bind('eventForm','submit',e => {
    e.preventDefault(); const f = e.currentTarget.elements, item = { id:editingEvent || uid(), title:f.title.value.trim(), date:f.date.value, time:f.time.value, note:f.note.value.trim() }, next = copy();
    const i = next.events.findIndex(e => e.id === item.id); if(i < 0) next.events.push(item); else next.events[i] = item;
    commit(next); closeModal('eventBackdrop'); toast('Kegiatan tersimpan.');
  });
  bind('eventCards','click',e => {
    const edit = e.target.closest('[data-event-edit]'), del = e.target.closest('[data-event-delete]');
    if (edit) openEvent(edit.dataset.eventEdit);
    if (del && confirm('Hapus kegiatan ini?')) { const next = copy(); next.events = next.events.filter(e => e.id !== del.dataset.eventDelete); commit(next); toast('Kegiatan dihapus.'); }
  });
  ['modalBackdrop','eventBackdrop','committeeBackdrop'].forEach(id => bind(id,'click',e => { if (e.target === $(id)) closeModal(id); }));
  document.addEventListener('keydown',e => {
    const modal = document.querySelector('.modal-backdrop:not(.hidden)'); if (!modal) return;
    if(e.key === 'Escape') closeModal(modal.id);
    if(e.key === 'Tab') {
      const focusable = [...modal.querySelectorAll('button,input:not([type=hidden]),select,textarea')].filter(el => !el.disabled), first = focusable[0], last = focusable.at(-1);
      if(e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let busy = false;
  async function backupTask(fn) {
    if (busy) return; busy = true; ['createBackup','restoreBackup'].forEach(id => $(id).disabled = true);
    try { await fn(); } finally { busy = false; $('backupPassword').value = ''; ['createBackup','restoreBackup'].forEach(id => $(id).disabled = false); }
  }
  bind('createBackup','click',() => backupTask(async () => {
    if (locked) throw new Error('Penyimpanan bermasalah. Backup dibatalkan agar tidak mencadangkan data kosong.');
    const snapshot = copy(); snapshot.lastBackup = new Date().toISOString();
    const text = await C.encrypt(snapshot,$('backupPassword').value);
    download(new Blob([text],{type:'application/octet-stream'}),`Amanah-Web-${C.localDay()}.amanah`);
    // Preserve edits that may have happened while encryption was running.
    const next = copy(); next.lastBackup = snapshot.lastBackup; commit(next);
    toast('File backup dibuat. Pastikan disimpan di Files/Unduhan; waktu ini bukan jaminan file berhasil disimpan.');
  }));
  bind('restoreBackup','click',() => { if ($('backupPassword').value.length < 8) throw new Error('Isi kata sandi backup dahulu (minimal 8 karakter).'); $('backupFile').click(); });
  bind('backupFile','change',async e => {
    const file = e.target.files[0]; if (!file) return;
    try { await backupTask(async () => {
      if(file.size > 12000000) throw new Error('File maksimal 12 MB.');
      const restored = await C.decrypt(await file.text(),$('backupPassword').value);
      if(!confirm(`Pulihkan ${restored.transactions.length} transaksi dan ${restored.events.length} kegiatan untuk ${restored.profile.name}? Semua data Web saat ini akan diganti. Buat backup terlebih dahulu.`)) return;
      commit(restored); toast('Backup berhasil dipulihkan.');
    }); } finally { e.target.value = ''; }
  });
  bind('clearData','click',() => {
    if(busy) throw new Error('Tunggu proses backup selesai.');
    if(confirm('Hapus seluruh data Amanah Kas Web pada perangkat ini? Buat backup dahulu.')) {
      if(prompt('Ketik HAPUS untuk mengonfirmasi penghapusan permanen:') === 'HAPUS') { commit(C.fresh()); toast('Data Web perangkat ini dihapus.'); }
    }
  });
  window.addEventListener('storage',e => {
    if(e.key !== C.KEY && e.key !== null) return;
    try { state = e.newValue ? C.validate(JSON.parse(e.newValue)) : C.fresh(); render(); toast('Data diperbarui dari tab lain. Muat ulang formulir yang sedang diedit.'); }
    catch { locked = true; fatal('Data berubah menjadi format yang tidak valid di tab lain. Penulisan dihentikan.'); }
  });
  bind('installHelp','click',() => { $('installInstructions').hidden = !$('installInstructions').hidden; });
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt',e => { e.preventDefault(); deferredPrompt = e; $('installApp').hidden = false; });
  bind('installApp','click',async () => { if(deferredPrompt) { await deferredPrompt.prompt(); deferredPrompt = null; $('installApp').hidden = true; } });
  function updateInstallStatus() { $('displayStatus').textContent = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'Dibuka sebagai aplikasi mandiri' : 'Dibuka di browser · pasang melalui menu Bagikan'; }
  updateInstallStatus();
  async function updateOfflineStatus() {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const keys = await caches.keys();
      const key = keys.filter(k => k.startsWith('amanah-kas-shell-')).at(-1);
      if (!registration || !key) throw new Error('Cache belum tersedia');
      const cache = await caches.open(key);
      $('offlineStatus').textContent = await cache.match(new URL('index.html',location.href).href) ? 'File aplikasi siap offline. Buka kembali dari ikon yang sama.' : 'Menyiapkan file offline… tetap terhubung sebentar.';
    } catch { $('offlineStatus').textContent = 'Cache offline belum tersedia. Gunakan HTTPS dan izinkan penyimpanan situs.'; }
  }
  if('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    // updateViaCache:'none': never let the browser HTTP cache the sw.js bytes, so a new
    // deployment is detected even behind an aggressive CDN.
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(async registration => {
      await navigator.serviceWorker.ready; updateOfflineStatus();
      registration.addEventListener('updatefound',() => {
        const worker = registration.installing;
        if(worker) worker.addEventListener('statechange',() => { if(worker.state === 'installed' && navigator.serviceWorker.controller) toast('Pembaruan tersedia. Tutup seluruh jendela Amanah Kas lalu buka kembali.'); });
      });
    }).catch(err => { console.error(err); $('offlineStatus').textContent = 'Persiapan offline gagal. Periksa koneksi lalu muat ulang.'; });
    navigator.serviceWorker.addEventListener('controllerchange',updateOfflineStatus);
  } else $('offlineStatus').textContent = 'Offline/PWA memerlukan alamat HTTPS (atau localhost untuk pengujian).';
  if(navigator.storage && navigator.storage.persist) bind('requestPersistence','click',async () => { const ok = await navigator.storage.persist(); toast(ok ? 'Penyimpanan persisten diizinkan. Backup tetap diperlukan.' : 'Browser tidak menjamin penyimpanan persisten. Tetap buat backup.'); });
  else $('requestPersistence').hidden = true;
  $('todayLabel').textContent = new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).toUpperCase();
  render(); navigate(location.hash.slice(1),false);
})();
