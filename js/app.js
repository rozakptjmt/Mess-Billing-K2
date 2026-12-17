/* Kerangka aplikasi: login, router, tata letak, muat data */
(function () {
  'use strict';
  const { S, V, ACT, esc, ikon } = K2;
  const NAV = [
    ['beranda', 'Beranda', 'home'], ['tagihan', 'Tagihan', 'file-text'], ['bayar', 'Bayar', 'credit-card'],
    ['riwayat', 'Riwayat', 'history'], ['verifikasi', 'Verifikasi', 'shield-check'], ['laporan', 'Laporan', 'bar-chart-3'], ['pengaturan', 'Pengaturan', 'settings']
  ];
  const MOBILE = ['beranda', 'tagihan', 'bayar', 'riwayat'];
  const root = () => document.getElementById('app');

  K2.head = (judul, sub, aksi) => `<header class="between wrap"><div><h1 class="h24">${esc(judul)}</h1><p class="muted">${esc(sub || '')}</p></div>${aksi ? `<div class="row wrap">${aksi}</div>` : ''}</header>`;
  K2.skeleton = () => `<div class="page" aria-label="Memuat data" aria-busy="true"><div class="sk" style="height:32px;width:200px"></div><div class="grid g-hero"><div class="sk" style="height:380px"></div><div class="col g22"><div class="sk" style="height:105px"></div><div class="sk" style="height:105px"></div><div class="sk" style="height:140px"></div></div></div></div>`;

  /* ---------- Data ---------- */
  K2.muat = async function (paksa) {
    const j = await K2.api('bootstrap', {});
    S.data = j.data; S.user = j.data.user;
    K2.lsSet('k2_cache', JSON.stringify({ u: S.user.id, d: j.data }));
    return j.data;
  };
  K2.segarkan = async function () {
    try { await K2.muat(); } catch (e) { K2.toast(e.message, true); }
    K2.render();
  };

  /* ---------- Login / keluar ---------- */
  function halamanLogin(pesan) {
    root().innerHTML = `<main class="login"><form class="card" id="f-login" novalidate>
      <div class="row g16"><div class="ibox b lg">${ikon('zap')}</div><div><h1 class="t18">Mess Billing System K2</h1><p class="muted sm">Kelola iuran listrik &amp; sampah untuk Jose, David, dan Rozak</p></div></div>
      ${pesan ? `<div class="alert bad" role="alert">${ikon('alert-circle')}<span>${esc(pesan)}</span></div>` : ''}
      <div class="field"><label for="lu">Username</label><input class="input" id="lu" autocomplete="username" autocapitalize="none" required><span class="err" id="eu" hidden>Username wajib diisi.</span></div>
      <div class="field"><label for="lp">Kata Sandi</label><input class="input" id="lp" type="password" autocomplete="current-password" required><span class="err" id="ep" hidden>Kata sandi minimal 6 karakter.</span></div>
      <button class="btn primary" type="submit">Masuk</button>
      <p class="muted sm" style="text-align:center">Akses khusus penghuni Mess K2 • Sesi terenkripsi</p></form></main>`;
    K2.icons();
    document.getElementById('f-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = document.getElementById('lu').value.trim(), p = document.getElementById('lp').value;
      document.getElementById('eu').hidden = !!u; document.getElementById('ep').hidden = p.length >= 6;
      if (!u || p.length < 6) return;
      const btn = e.target.querySelector('button');
      await K2.sibuk(btn, async () => {
        let j;
        try { j = await K2.api('login', { username: u, sandi: p }); }
        catch (er) { halamanLogin(er.message); return; }
        S.token = j.data.token; S.user = j.data.user;
        K2.lsSet('k2_token', S.token);
        location.hash = '#/beranda';
        S.data = null; K2.render(); K2.segarkan();
      });
    });
  }
  K2.keluar = function (otomatis) {
    S.token = null; S.user = null; S.data = null;
    K2.lsDel('k2_token'); K2.lsDel('k2_cache');
    stopPoll();
    halamanLogin(otomatis === true ? 'Sesi berakhir. Silakan masuk lagi.' : '');
  };
  ACT.keluar = () => K2.keluar();
  ACT.tutup = () => K2.tutupModal();

  /* ---------- Tata letak ---------- */
  function kerangka(aktif) {
    const u = S.user, n = (S.data && S.data.menunggu_verifikasi) || 0;
    const badge = (k) => (k === 'verifikasi' && n ? `<span class="pill" style="margin-left:auto;background:rgba(251,191,36,.2);color:var(--warn);padding:0 8px">${n}</span>` : '');
    const sisi = NAV.map(([k, t, i]) => `<a href="#/${k}" ${aktif === k ? 'class="on" aria-current="page"' : ''}>${ikon(i)}<span>${t}</span>${badge(k)}</a>`).join('');
    const bawah = MOBILE.map((k) => { const m = NAV.find((x) => x[0] === k); return `<a href="#/${k}" ${aktif === k ? 'class="on" aria-current="page"' : ''}>${ikon(m[2])}<span>${m[1]}</span></a>`; }).join('')
      + `<button data-act="lainnya" aria-label="Menu lainnya">${ikon('menu')}<span>Lainnya${n ? ' •' : ''}</span></button>`;
    root().innerHTML = `<div class="shell">
      <aside class="side"><div>
        <a class="brand" href="#/beranda"><div class="ibox b">${ikon('zap')}</div><div><p class="t16">Mess K2</p><p class="muted sm">Billing System</p></div></a>
        <nav class="nav" aria-label="Menu utama">${sisi}</nav></div>
        <div class="profile"><div class="row" style="min-width:0"><div class="avatar" aria-hidden="true">${esc(u.nama[0])}</div><div style="min-width:0"><p class="md">${esc(u.nama)}</p><p class="muted sm">${esc(u.peran)}</p></div></div>
          <button class="btn ghost sm" data-act="keluar" aria-label="Keluar" style="min-width:44px">${ikon('log-out')}</button></div></aside>
      <main class="main" id="main"><div id="view"></div></main>
      <nav class="bottom" aria-label="Navigasi seluler">${bawah}</nav></div>`;
  }
  ACT.lainnya = () => {
    const n = (S.data && S.data.menunggu_verifikasi) || 0;
    K2.modal(`<div class="between"><h2 class="t16">Menu lainnya</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${ikon('x')}</button></div>
      <nav class="nav" style="margin:0" aria-label="Menu lainnya">
      <a href="#/verifikasi" data-act="tutup">${ikon('shield-check')}Verifikasi${n ? `<span class="pill" style="margin-left:auto;background:rgba(251,191,36,.2);color:var(--warn)">${n}</span>` : ''}</a>
      <a href="#/laporan" data-act="tutup">${ikon('bar-chart-3')}Laporan</a>
      <a href="#/pengaturan" data-act="tutup">${ikon('settings')}Pengaturan</a>
      <button data-act="keluar">${ikon('log-out')}Keluar (${esc(S.user.nama)})</button></nav>`);
  };

  /* ---------- Router ---------- */
  let pollTimer = null;
  function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }
  K2.poll = (fn, ms) => { stopPoll(); pollTimer = setInterval(fn, ms); };
  K2.stopPoll = stopPoll;

  function parse() {
    const h = (location.hash || '#/beranda').slice(2);
    const [path, qs] = h.split('?');
    const bagian = path.split('/');
    const q = {}; (qs || '').split('&').forEach((p) => { if (p) { const [a, b] = p.split('='); q[a] = decodeURIComponent(b || ''); } });
    return { nama: bagian[0] || 'beranda', arg: bagian.slice(1), q };
  }
  K2.render = function () {
    const r = parse();
    stopPoll();
    if (r.nama === 'cek') return V.cek(r);
    if (!S.token) return halamanLogin();
    if (!S.user) return;
    const aktif = V[r.nama] ? r.nama : 'beranda';
    kerangka(aktif === 'tagihan' && r.arg[0] ? 'tagihan' : aktif);
    const el = document.getElementById('view');
    if (!S.data) { el.innerHTML = K2.skeleton(); K2.icons(); return; }
    V[aktif](el, r);
    K2.icons();
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', K2.render);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = ACT[el.dataset.act];
    if (f) { if (el.tagName !== 'A') e.preventDefault(); f(el, e); }
  });

  /* ---------- Mulai ---------- */
  async function mulai() {
    S.token = K2.lsGet('k2_token');
    const r = parse();
    if (r.nama === 'cek') return K2.render();
    if (!S.token) return halamanLogin();
    try {
      const c = JSON.parse(K2.lsGet('k2_cache') || 'null');
      if (c && c.d) { S.data = c.d; S.user = c.d.user; }
    } catch (e) { /* abaikan */ }
    if (!S.user) { S.user = { nama: '…', peran: '' }; }
    K2.render();
    try { await K2.muat(); K2.render(); }
    catch (e) { if (S.token) { K2.toast(e.message, true); if (!S.data) { S.user = null; halamanLogin(e.message); } } }
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  document.addEventListener('DOMContentLoaded', mulai);
  window.addEventListener('online', () => { if (S.token) K2.segarkan(); });
})();
