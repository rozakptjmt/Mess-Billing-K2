/* Pustaka dasar: format, API, UI helper */
'use strict';
const K2 = window.K2 = { S: { user: null, token: null, data: null }, ACT: {}, V: {} };

/* ---------- Format ---------- */
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const bln3 = (i) => BLN[i].slice(0, 3);
K2.rp = (n) => 'Rp' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
K2.rpS = (n) => { n = Number(n) || 0; if (n >= 1e6) return 'Rp' + (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + 'jt'; if (n >= 1e3) return 'Rp' + Math.round(n / 1e3) + 'rb'; return 'Rp' + n; };
K2.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
K2.tgl = (s) => { if (!s) return '—'; const [y, m, d] = s.slice(0, 10).split('-'); return +d + ' ' + bln3(+m - 1) + ' ' + y; };
K2.tglJam = (s) => (s ? K2.tgl(s) + ', ' + s.slice(11, 16) : '—');
K2.periode = (p) => (p ? BLN[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4) : '');
K2.periodeS = (p) => (p ? bln3(+p.slice(5, 7) - 1) + ' ' + p.slice(0, 4) : '');
K2.hariIni = () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
K2.tambahHari = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
K2.metode = (m) => ({ TRANSFER: 'Transfer Bank', QRIS_STATIS: 'QRIS Statis', QRIS_DINAMIS: 'QRIS Otomatis' }[m] || m);
K2.badge = (st) => {
  const kelas = { Lunas: 'b-lunas', 'Menunggu Verifikasi': 'b-tunggu', 'Menunggu Pembayaran': 'b-tunggu', 'Belum Bayar': 'b-belum', Draf: 'b-draf', Batal: 'b-draf', Ditolak: 'b-belum', Kedaluwarsa: 'b-belum', Dibatalkan: 'b-draf', Dikoreksi: 'b-draf', Terbit: 'b-info' }[st] || 'b-draf';
  return `<span class="badge ${kelas}">${K2.esc(st)}</span>`;
};
K2.ikon = (n, c) => `<i data-lucide="${n}"${c ? ` class="${c}"` : ''} aria-hidden="true"></i>`;
K2.icons = () => { try { if (window.lucide) window.lucide.createIcons(); } catch (e) { /* abaikan */ } };
K2.user = (id) => ((K2.S.data && K2.S.data.users) || []).find((u) => u.id === id) || { nama: id, warna: '#64748B' };
K2.isAdmin = () => K2.S.user && K2.S.user.peran === 'Admin';

/* ---------- Penyimpanan lokal aman ---------- */
K2.lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
K2.lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* abaikan */ } };
K2.lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } };

/* ---------- API ---------- */
K2.api = async function (action, data, opt) {
  opt = opt || {};
  const url = window.K2_CONFIG.GAS_URL;
  if (!url || url.indexOf('GANTI_') === 0) throw new Error('GAS_URL belum diisi di js/config.js');
  const body = { action, data: data || {}, token: K2.S.token };
  if (opt.tulis) body.reqId = opt.reqId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  } catch (e) { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); }
  let j;
  try { j = await res.json(); } catch (e) { throw new Error('Respons server tidak valid.'); }
  if (!j.success) {
    if (/Sesi/.test(j.message || '')) { K2.keluar(true); }
    throw new Error(j.message || 'Terjadi kesalahan.');
  }
  return j;
};

/* ---------- Toast & modal ---------- */
K2.toast = (msg, bad) => {
  const host = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.setAttribute('role', bad ? 'alert' : 'status');
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), bad ? 6000 : 3500);
};
K2.modal = (html, wide) => {
  K2.tutupModal();
  const o = document.createElement('div');
  o.className = 'overlay'; o.id = 'overlay';
  o.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  o.addEventListener('mousedown', (e) => { if (e.target === o) K2.tutupModal(); });
  document.body.appendChild(o);
  K2.icons();
  const f = o.querySelector('input,select,textarea,button.primary');
  if (f && window.innerWidth > 768) f.focus();
  return o.firstElementChild;
};
K2.tutupModal = () => { const o = document.getElementById('overlay'); if (o) o.remove(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') K2.tutupModal(); });

/* Jalankan aksi async pada tombol: cegah tekan dua kali, tampilkan error */
K2.sibuk = async (btn, fn) => {
  if (btn && btn.disabled) return;
  const teks = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Memproses…'; }
  try { return await fn(); }
  catch (e) { K2.toast(e.message, true); }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = teks; K2.icons(); } }
};

/* ---------- Berkas ---------- */
K2.bacaBerkas = (file) => new Promise((ok, no) => {
  const maks = 5 * 1024 * 1024;
  const mime = file.type;
  if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(mime) < 0) return no(new Error('Format harus JPG, PNG, WEBP, atau PDF.'));
  const kePayload = (blob, nama) => {
    if (blob.size > maks) return no(new Error('Ukuran berkas maksimal 5 MB.'));
    const fr = new FileReader();
    fr.onload = () => ok({ nama, mime: blob.type, base64: String(fr.result).split(',')[1] });
    fr.onerror = () => no(new Error('Gagal membaca berkas.'));
    fr.readAsDataURL(blob);
  };
  if (mime === 'application/pdf') return kePayload(file, file.name);
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    const sisi = 1600, skala = Math.min(1, sisi / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * skala); c.height = Math.round(img.height * skala);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob((b) => { if (b && b.size < file.size) kePayload(b, file.name.replace(/\.\w+$/, '') + '.jpg'); else kePayload(file, file.name); }, 'image/jpeg', 0.82);
  };
  img.onerror = () => { URL.revokeObjectURL(url); kePayload(file, file.name); };
  img.src = url;
});
K2.lihatBerkas = async (id) => {
  try {
    const r = (await K2.api('getFile', { id })).data;
    const bin = atob(r.base64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], { type: r.mime }));
    if (r.mime === 'application/pdf') { window.open(url, '_blank'); return; }
    K2.modal(`<div class="between"><h2 class="t16">Berkas</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${K2.ikon('x')}</button></div><img src="${url}" alt="Berkas terunggah" style="width:100%;border-radius:8px">`);
  } catch (e) { K2.toast(e.message, true); }
};
K2.muatBerkasSrc = async (id) => {
  const r = (await K2.api('getFile', { id })).data;
  return 'data:' + r.mime + ';base64,' + r.base64;
};
K2.muatLib = (src) => new Promise((ok, no) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = () => no(new Error('Gagal memuat pustaka. Periksa koneksi internet.'));
  document.head.appendChild(s);
});
K2.salin = async (teks) => {
  try { await navigator.clipboard.writeText(teks); K2.toast('Tersalin.'); } catch (e) { K2.toast('Gagal menyalin. Salin manual.', true); }
};
/* QR sebagai SVG string dari qrcode-generator */
K2.qrSvg = (teks, ukuran) => {
  const q = window.qrcode(0, 'M'); q.addData(teks); q.make();
  const n = q.getModuleCount(), sel = ukuran || 4;
  let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c},${r}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><path d="${p}" fill="#000"/></svg>`;
};
K2.QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
K2.JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
K2.AUTOTABLE = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js';
K2.XLSX = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
