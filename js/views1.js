/* Tampilan: Beranda, Tagihan, Tambah Tagihan */
(function () {
  'use strict';
  const { S, V, ACT, esc, ikon, rp, badge } = K2;
  const D = () => S.data;

  /* ======================= BERANDA ======================= */
  function nice(max) { if (max <= 0) return 100000; const p = Math.pow(10, Math.floor(Math.log10(max))); const m = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x * p >= max); return m * p; }
  V.beranda = function (el) {
    const d = D().dashboard, ds = D().users, n = D().menunggu_verifikasi;
    const per = d.perubahan;
    const pill = per === null ? `<span class="muted sm">Belum ada data bulan lalu</span>`
      : `<span class="pill ${per > 0 ? 'bad' : 'ok'} tnum">${ikon(per > 0 ? 'trending-up' : 'trending-down')}${per > 0 ? '+' : ''}${String(per).replace('.', ',')}%</span><span class="muted sm">vs bulan lalu</span>`;
    const maxT = Math.max(1, d.puncak);
    const tren = d.tren.map((x, i) => `<div class="${i === 11 ? 'now' : ''}" title="${K2.periodeS(x.periode)}: ${rp(x.total)}"><i style="height:${Math.max(2, Math.round(x.total / maxT * 100))}%"></i><span>${K2.periodeS(x.periode).slice(0, 3)}</span></div>`).join('');
    const total = d.total || 0, kL = d.kategori.Listrik, kS = d.kategori.Sampah;
    const C = 2 * Math.PI * 46, pL = total ? kL / total : 0;
    const donut = total ? `<circle cx="60" cy="60" r="46" fill="none" stroke="#14EBA3" stroke-width="14" stroke-dasharray="${(C * pL).toFixed(1)} ${C.toFixed(1)}"/><circle cx="60" cy="60" r="46" fill="none" stroke="#F97316" stroke-width="14" stroke-dasharray="${(C * (1 - pL)).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-C * pL).toFixed(1)}"/>` : '';
    const pct = (x) => (total ? Math.round(x / total * 100) : 0);
    const vals = ds.map((u) => d.per_penghuni[u.id] || 0), mx = nice(Math.max(...vals, 1));
    const bars = ds.map((u, i) => `<div><span class="sm tnum">${rp(vals[i])}</span><i style="height:${Math.max(2, Math.round(vals[i] / mx * 78))}%;background:${esc(u.warna)}"></i><span class="md">${esc(u.nama)}</span></div>`).join('');
    const cepat = d.paling_cepat;
    el.innerHTML = `<div class="page">
      ${K2.head('Beranda', 'Ringkasan iuran listrik & sampah Mess K2 • ' + K2.periode(d.bulan), `<a class="btn" href="#/verifikasi">${ikon('shield-check', 'c-warn')}Verifikasi${n ? `<span class="pill" style="background:rgba(251,191,36,.2);color:var(--warn);padding:0 8px">${n}</span>` : ''}</a>`)}
      <div class="grid g-hero">
        <article class="card hero col g22" style="justify-content:space-between">
          <div class="col g16">
            <div class="between" style="align-items:flex-start"><div class="row g16"><div class="ibox lg">${ikon('wallet')}</div><div><h2 class="t16">Total Tagihan</h2><p class="muted sm">${K2.periode(d.bulan)}</p></div></div>
              <span class="pill pri">${ikon('file-text')}${d.jumlah_tagihan} tagihan</span></div>
            <div class="col g8"><p class="d44 tnum">${rp(total)}</p><div class="row wrap">${pill}</div></div>
            <div class="stats">
              <div class="col g4"><span class="muted sm">Bagian Saya</span><span class="t18 tnum">${rp(d.bagian_saya)}</span><span class="muted sm">per penghuni</span></div>
              <div class="col g4"><span class="muted sm">Tagihan Tertinggi</span><span class="t18 tnum">${rp(d.tertinggi ? d.tertinggi.total : 0)}</span><span class="muted sm">${d.tertinggi ? esc(d.tertinggi.jenis) : '—'}</span></div>
              <div class="col g4"><span class="muted sm">Kategori Terbesar</span><span class="t18">${d.kategori_terbesar ? esc(d.kategori_terbesar.jenis) : '—'}</span><span class="muted sm tnum">${d.kategori_terbesar ? d.kategori_terbesar.persen + '%' : ''}</span></div>
              <div class="col g4"><span class="muted sm">Rata-rata per Penghuni</span><span class="t18 tnum">${rp(d.rata_per_penghuni)}</span><span class="muted sm">${ds.length} penghuni</span></div>
            </div></div>
          <div class="col g16 sep"><div class="between"><div class="row">${ikon('bar-chart-2', 'muted')}<h3 class="t16">Tren Tagihan 12 Bulan</h3></div><span class="muted sm tnum">Puncak: ${rp(d.puncak)}</span></div><div class="trend" role="img" aria-label="Grafik batang tagihan 12 bulan terakhir">${tren}</div></div>
        </article>
        <div class="col g22" style="justify-content:space-between">
          <article class="card"><div class="between" style="align-items:flex-start"><div class="col g4"><h2 class="t16">Rata-rata Bulanan</h2><p class="h24 tnum" style="margin-top:4px">${rp(d.rata_bulanan)}</p><p class="muted sm">6 bulan terakhir</p></div><div class="ibox" style="background:rgba(248,113,113,.15);color:var(--bad);width:36px">${ikon('trending-up')}</div></div></article>
          <article class="card"><div class="between" style="align-items:flex-start"><div class="col g4"><h2 class="t16">Paling Cepat Bayar</h2><p class="h24" style="margin-top:4px">${cepat ? esc(K2.user(cepat.id_pengguna).nama) : '—'}</p><p class="muted sm">${cepat ? 'rata-rata ' + String(cepat.rata_hari).replace('.', ',') + ' hari setelah terbit' : 'Belum ada pembayaran lunas'}</p></div><div class="ibox" style="background:rgba(249,115,22,.15);color:var(--orange);width:36px">${ikon('award')}</div></div></article>
          <article class="card col g16 c-status"><div class="between"><div><h2 class="t16">Status Pembayaran</h2><p class="muted sm">Periode ${K2.periode(d.bulan)}</p></div><a class="link" href="#/bayar">Bayar Sekarang ${ikon('arrow-up-right')}</a></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><div><p class="t18 c-ok tnum">${rp(d.status.terkumpul)}</p><p class="muted sm">Terkumpul</p></div><div><p class="t18 c-bad tnum">${rp(d.status.belum)}</p><p class="muted sm">Belum Lunas</p></div></div>
            <div class="col g4"><div class="prog" role="progressbar" aria-valuenow="${d.status.persen}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres pembayaran ${d.status.persen}%"><div style="width:${d.status.persen}%"></div></div><div class="between muted sm"><span>${d.status.penghuni_lunas} penghuni lunas</span><span>${d.status.penghuni_belum} belum lunas</span></div></div></article>
        </div></div>
      <div class="grid g-two">
        <article class="card col g22" style="justify-content:space-between"><div><h2 class="t18">Ringkasan</h2><p class="muted sm">${K2.periode(d.bulan)}</p></div>
          <div class="row g22 wrap" style="justify-content:center"><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="Listrik ${pct(kL)}%, Sampah ${pct(kS)}%"><circle cx="60" cy="60" r="46" fill="none" stroke="#1E293B" stroke-width="14"/>${donut}</svg><div><span class="t16 tnum">${rp(total)}</span><span class="muted sm">Total</span></div></div>
            <div class="grow col g16" style="min-width:200px">
              ${[['Listrik', kL, '#14EBA3'], ['Sampah', kS, '#F97316']].map(([n2, v, c]) => `<div class="between"><div class="row"><span class="dot" style="background:${c}"></span><span>${n2}</span></div><div class="row g16 tnum"><span class="muted">${rp(v)}</span><span class="md">${pct(v)}%</span></div></div>`).join('')}</div></div></article>
        <article class="card col g22" style="justify-content:space-between"><div class="between" style="align-items:flex-start"><div><h2 class="t18">Pembayaran per Penghuni</h2><p class="muted sm">Akumulasi 6 bulan terakhir</p></div><button class="link m" data-act="penghuni">Lihat Penghuni ${ikon('arrow-up-right')}</button></div>
          <div class="row" style="align-items:stretch;gap:16px"><div class="col muted sm tnum right" style="justify-content:space-between;height:180px;padding-bottom:24px"><span>${K2.rpS(mx)}</span><span>${K2.rpS(mx * 2 / 3)}</span><span>${K2.rpS(mx / 3)}</span><span>Rp0</span></div><div class="bars grow">${bars}</div></div></article>
      </div></div>`;
  };
  ACT.penghuni = () => {
    const d = D().dashboard;
    const baris = D().users.map((u) => {
      const r = []; D().tagihan.filter((t) => t.status === 'Terbit' && t.periode === d.bulan).forEach((t) => t.rincian.filter((x) => x.id_pengguna === u.id).forEach((x) => r.push(x)));
      const bel = r.filter((x) => x.status !== 'Lunas').reduce((s, x) => s + x.jumlah, 0);
      return `<div class="person"><div class="row"><div class="avatar" style="background:${esc(u.warna)}26;color:${esc(u.warna)}">${esc(u.nama[0])}</div><div><p class="md">${esc(u.nama)}</p><p class="muted sm">${esc(u.peran)}</p></div></div>${r.length ? (bel ? `<span class="badge b-belum tnum">Sisa ${rp(bel)}</span>` : badge('Lunas')) : '<span class="muted sm">Belum ada tagihan</span>'}</div>`;
    }).join('');
    K2.modal(`<div class="between"><h2 class="t16">Penghuni Mess K2</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${ikon('x')}</button></div><div>${baris}</div>${K2.isAdmin() ? `<a class="btn" href="#/pengaturan" data-act="tutup">${ikon('settings')}Kelola penghuni</a>` : ''}`);
  };

  /* ======================= TAGIHAN ======================= */
  const F = { bulan: '', jenis: '', status: '' };
  const myR = (t) => t.rincian.find((r) => r.id_pengguna === S.user.id);
  function aksiTagihan(t) {
    const a = [];
    if (t.id_berkas) a.push(`<button class="btn ghost sm" data-act="berkas" data-id="${t.id_berkas}">${ikon('paperclip')}Berkas</button>`);
    if (t.status === 'Draf') {
      a.push(`<a class="btn sm" href="#/tagihan/ubah/${t.id}">Ubah Draf</a>`, `<button class="btn primary sm" data-act="terbit" data-id="${t.id}">Terbitkan</button>`, `<button class="btn danger sm" data-act="hapusDraf" data-id="${t.id}">Hapus</button>`);
    } else if (t.status === 'Terbit') {
      const r = myR(t);
      if (r && r.status === 'Belum Bayar') a.push(`<a class="btn primary sm" href="#/bayar">Bayar</a>`);
      if (t.rincian.some((x) => x.status === 'Menunggu Verifikasi' && x.id_pengguna !== S.user.id)) a.push(`<a class="btn sm" href="#/verifikasi">Verifikasi</a>`);
      if (t.status_tampil === 'Lunas') a.push(`<a class="btn sm" href="#/riwayat">Lihat Struk</a>`);
      if (t.rincian.every((x) => x.status === 'Belum Bayar')) a.push(`<button class="btn danger sm" data-act="batalTagihan" data-id="${t.id}">Batalkan</button>`);
    }
    return a.join('');
  }
  const rincianHtml = (t) => t.rincian.map((r) => { const u = K2.user(r.id_pengguna); return `<div class="between" style="padding:4px 0"><div class="row"><span class="dot" style="background:${esc(u.warna)}"></span><span>${esc(u.nama)}</span></div><div class="row g16"><span class="tnum">${rp(r.jumlah)}</span>${badge(r.status)}</div></div>`; }).join('') || '<span class="muted sm">Rincian dibuat saat diterbitkan.</span>';

  V.tagihan = function (el, r) {
    if (r.arg[0] === 'baru') return wizard(el, null);
    if (r.arg[0] === 'ubah') return wizard(el, r.arg[1]);
    W = null;
    const semua = D().tagihan.filter((t) => t.status !== 'Batal').slice().sort((a, b) => (a.periode === b.periode ? (a.jenis < b.jenis ? -1 : 1) : (a.periode < b.periode ? 1 : -1)));
    const bulanList = Array.from(new Set(semua.map((t) => t.periode)));
    const rows = semua.filter((t) => (!F.bulan || t.periode === F.bulan) && (!F.jenis || t.jenis === F.jenis) && (!F.status || t.status_tampil === F.status));
    const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
    const tbl = rows.map((t) => `<tr><td><button class="link m" data-act="buka" data-id="${t.id}" aria-expanded="false" aria-label="Rincian ${esc(t.jenis)} ${K2.periode(t.periode)}">${ikon('chevron-right')}</button>${K2.periode(t.periode)}</td><td>${esc(t.jenis)}</td><td class="tnum">${rp(t.total)}</td><td>${K2.tgl(t.jatuh_tempo)}</td><td>${badge(t.status_tampil)}</td><td><div class="row wrap">${aksiTagihan(t)}</div></td></tr>
      <tr class="sub" data-sub="${t.id}" hidden><td colspan="6">${rincianHtml(t)}</td></tr>`).join('');
    const mob = rows.map((t) => `<div class="mcard"><div class="between"><div><p class="md">${esc(t.jenis)} • ${K2.periode(t.periode)}</p><p class="muted sm">Jatuh tempo ${K2.tgl(t.jatuh_tempo)}</p></div>${badge(t.status_tampil)}</div><p class="t18 tnum">${rp(t.total)}</p><div class="sep">${rincianHtml(t)}</div><div class="row wrap">${aksiTagihan(t)}</div></div>`).join('');
    el.innerHTML = `<div class="page">${K2.head('Daftar Tagihan', 'Pantau tagihan listrik dan iuran sampah bulanan serta rincian per penghuni', `<a class="btn primary" href="#/tagihan/baru">${ikon('plus')}Tambah Tagihan</a>`)}
      <div class="filters"><div class="field"><label for="fb">Bulan</label><select class="input" id="fb" data-filter="bulan">${opt('', 'Semua Bulan', F.bulan)}${bulanList.map((b) => opt(b, K2.periode(b), F.bulan)).join('')}</select></div>
      <div class="field"><label for="fj">Jenis Iuran</label><select class="input" id="fj" data-filter="jenis">${opt('', 'Semua Jenis', F.jenis)}${opt('Listrik', 'Listrik', F.jenis)}${opt('Sampah', 'Sampah', F.jenis)}</select></div>
      <div class="field"><label for="fs">Status</label><select class="input" id="fs" data-filter="status">${['', 'Belum Bayar', 'Menunggu Verifikasi', 'Lunas', 'Draf'].map((s) => opt(s, s || 'Semua Status', F.status)).join('')}</select></div></div>
      ${rows.length ? `<div class="only-d tablewrap"><table><thead><tr><th>Periode</th><th>Jenis</th><th>Total</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${tbl}</tbody></table></div><div class="only-m">${mob}</div>` : `<div class="card flat col g16" style="align-items:center;text-align:center;padding:48px 16px">${ikon('inbox', 'muted')}<p class="t16">Belum ada tagihan</p><p class="muted">Tambahkan tagihan listrik atau iuran sampah untuk memulai.</p><a class="btn primary" href="#/tagihan/baru">Tambah Tagihan</a></div>`}</div>`;
    el.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', () => { F[s.dataset.filter] = s.value; V.tagihan(el, r); K2.icons(); }));
  };
  ACT.buka = (b) => {
    const row = document.querySelector(`[data-sub="${b.dataset.id}"]`);
    row.hidden = !row.hidden; b.setAttribute('aria-expanded', String(!row.hidden));
    b.firstElementChild && (b.firstElementChild.style.transform = row.hidden ? '' : 'rotate(90deg)');
    const sv = b.querySelector('svg'); if (sv) sv.style.transform = row.hidden ? '' : 'rotate(90deg)';
  };
  ACT.berkas = (b) => K2.lihatBerkas(b.dataset.id);
  ACT.terbit = (b) => K2.sibuk(b, async () => { await K2.api('terbitkanTagihan', { id: b.dataset.id }, { tulis: true }); K2.toast('Tagihan diterbitkan.'); await K2.segarkan(); });
  ACT.hapusDraf = (b) => { if (!confirm('Hapus draf ini?')) return; K2.sibuk(b, async () => { await K2.api('hapusDraf', { id: b.dataset.id }, { tulis: true }); K2.toast('Draf dihapus.'); await K2.segarkan(); }); };
  ACT.batalTagihan = (b) => {
    const m = K2.modal(`<h2 class="t16">Batalkan tagihan?</h2><p class="muted">Tagihan belum dibayar siapa pun, jadi aman dibatalkan. Periode ini bisa diterbitkan ulang.</p><div class="field"><label for="bc">Catatan (opsional)</label><input class="input" id="bc" maxlength="100"></div><div class="row" style="justify-content:flex-end"><button class="btn" data-act="tutup">Kembali</button><button class="btn danger" id="bok">Batalkan Tagihan</button></div>`);
    m.querySelector('#bok').onclick = (e) => K2.sibuk(e.currentTarget, async () => { await K2.api('batalkanTagihan', { id: b.dataset.id, catatan: m.querySelector('#bc').value }, { tulis: true }); K2.tutupModal(); K2.toast('Tagihan dibatalkan.'); await K2.segarkan(); });
  };

  /* ======================= TAMBAH / UBAH TAGIHAN ======================= */
  let W = null;
  function wizard(el, idUbah) {
    if (!W || W.idUbah !== (idUbah || null)) {
      const hari = Number(D().pengaturan.jatuh_tempo_hari || 7);
      W = { idUbah: idUbah || null, langkah: 1, jenis: 'Listrik', berkas: null, id_berkas: '', ocr: null, total: '', periode: K2.hariIni().slice(0, 7), jatuh_tempo: K2.tambahHari(K2.hariIni(), hari), keterangan: '', bagi: null };
      if (idUbah) {
        const t = D().tagihan.find((x) => x.id === idUbah);
        if (!t || t.status !== 'Draf') { location.hash = '#/tagihan'; return; }
        Object.assign(W, { jenis: t.jenis, id_berkas: t.id_berkas, total: String(t.total), periode: t.periode, jatuh_tempo: t.jatuh_tempo, keterangan: t.keterangan, langkah: 2 });
      }
    }
    gambarWizard(el);
  }
  function gambarWizard(el) {
    const s = (n, l) => `<div class="step ${W.langkah === n ? 'on' : (W.langkah > n ? 'done' : '')}"><b>${W.langkah > n ? '✓' : n}</b><span class="md">${l}</span></div>`;
    let isi = '';
    if (W.langkah === 1) {
      isi = `<div class="seg" role="tablist" aria-label="Jenis iuran"><button role="tab" class="${W.jenis === 'Listrik' ? 'on' : ''}" data-act="wjenis" data-v="Listrik">Tagihan Listrik (OCR)</button><button role="tab" class="${W.jenis === 'Sampah' ? 'on' : ''}" data-act="wjenis" data-v="Sampah">Iuran Sampah (Manual)</button></div>`;
      if (W.jenis === 'Listrik') {
        isi += `<div class="drop" id="drop" tabindex="0" role="button" aria-label="Pilih berkas tagihan">${ikon('upload-cloud')}<p class="t16">${W.berkas ? esc(W.berkas.nama) : 'Seret foto atau PDF tagihan ke sini'}</p><p class="muted sm">Format JPG, PNG, atau PDF • Maksimal 5 MB • Foto dikompres otomatis</p><span class="btn sm">Pilih Berkas</span></div><input type="file" id="berkas" accept="image/jpeg,image/png,image/webp,application/pdf" hidden>
        ${W.ocr ? (W.ocr.ocr ? `<div class="alert ok">${ikon('check-circle')}<div><p class="t">OCR berhasil${W.ocr.nominal ? ' — usulan nominal ' + rp(W.ocr.nominal) : ', tetapi nominal belum terdeteksi'}</p><p class="sm">${esc(W.ocr.cuplikan || '')}</p></div></div>` : `<div class="alert warn">${ikon('alert-triangle')}<div><p class="t">OCR gagal membaca berkas</p><p class="sm">Berkas tetap tersimpan. Isi nominal secara manual pada langkah berikutnya.</p></div></div>`) : ''}`;
      } else isi += `<div class="alert info">${ikon('info')}<span>Isi nominal total iuran sampah bulanan pada langkah berikutnya. Nominal bebas setiap bulan.</span></div>`;
      isi += `<div class="row" style="justify-content:flex-end"><a class="btn" href="#/tagihan">Batal</a><button class="btn primary" data-act="wlanjut1" ${W.jenis === 'Listrik' && !W.id_berkas ? 'disabled' : ''}>Lanjut ke Pemeriksaan</button></div>`;
    } else if (W.langkah === 2) {
      const kand = (W.ocr && W.ocr.kandidat || []).filter((x) => String(x) !== W.total).slice(0, 4);
      isi = `${W.jenis === 'Listrik' ? `<div class="alert info">${ikon('info')}<span>Periksa nominal sebelum terbit. Pastikan angka hasil OCR sesuai dengan struk asli.</span></div>` : ''}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
        <div class="field"><label for="wt">Nominal Total (Rp)</label><input class="input tnum" id="wt" inputmode="numeric" value="${esc(W.total)}" placeholder="450000"><span class="muted sm" id="wtp">${W.total ? rp(W.total) : ''}</span>${kand.length ? `<div class="row wrap">${kand.map((k) => `<button class="btn sm ghost" data-act="wpilih" data-v="${k}">${rp(k)}</button>`).join('')}</div>` : ''}</div>
        <div class="field"><label for="wp">Periode Tagihan</label><input class="input" type="month" id="wp" value="${esc(W.periode)}" ${W.idUbah ? '' : ''}></div>
        <div class="field"><label for="wj">Jatuh Tempo</label><input class="input" type="date" id="wj" value="${esc(W.jatuh_tempo)}"></div></div>
      <div class="field"><label for="wk">Keterangan (opsional)</label><input class="input" id="wk" maxlength="200" value="${esc(W.keterangan)}"></div>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-act="wkembali">${W.idUbah ? 'Batal' : 'Kembali'}</button><button class="btn primary" data-act="wlanjut2">Lanjut ke Pembagian</button></div>`;
    } else {
      isi = `<div class="card flat col g16" style="background:var(--surface-2)"><div><p class="muted sm">${esc(W.jenis)} • ${K2.periode(W.periode)} • Jatuh tempo ${K2.tgl(W.jatuh_tempo)}</p><p class="d44 tnum">${rp(W.total)}</p></div>
        <div>${(W.bagi || []).map((b) => { const u = K2.user(b.id_pengguna); return `<div class="person"><div class="row"><div class="avatar" style="background:${esc(u.warna)}26;color:${esc(u.warna)}">${esc(b.nama[0])}</div><span class="md">${esc(b.nama)}</span></div><span class="t16 tnum">${rp(b.jumlah)}</span></div>`; }).join('')}</div>
        <p class="muted sm">Sisa 1–2 rupiah dibebankan bergiliran tiap bulan. Total rincian selalu sama dengan total tagihan.</p></div>
        <div class="row wrap" style="justify-content:flex-end"><button class="btn" data-act="wkembali">Kembali</button><button class="btn" data-act="wsimpan" data-t="0">Simpan Draf</button><button class="btn primary" data-act="wsimpan" data-t="1">${ikon('send')}Terbitkan</button></div>`;
    }
    el.innerHTML = `<div class="page" style="max-width:760px">${K2.head(W.idUbah ? 'Ubah Draf Tagihan' : 'Tambah Tagihan', 'Unggah struk PLN atau masukkan iuran sampah bulanan')}
      <div class="steps" aria-label="Langkah">${s(1, 'Unggah / Input')}<span class="muted">›</span>${s(2, 'Periksa Nominal')}<span class="muted">›</span>${s(3, 'Pratinjau Bagi')}</div>
      <div class="card flat col g16">${isi}</div></div>`;
    K2.icons();
    const drop = el.querySelector('#drop'), inp = el.querySelector('#berkas');
    if (drop) {
      drop.onclick = () => inp.click();
      drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = () => drop.classList.remove('over');
      drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) pilihBerkas(e.dataTransfer.files[0]); };
      inp.onchange = () => inp.files[0] && pilihBerkas(inp.files[0]);
    }
    const wt = el.querySelector('#wt');
    if (wt) wt.oninput = () => { wt.value = wt.value.replace(/\D/g, ''); W.total = wt.value; el.querySelector('#wtp').textContent = wt.value ? rp(wt.value) : ''; };
  }
  async function pilihBerkas(file) {
    const view = document.getElementById('view');
    try {
      const p = await K2.bacaBerkas(file);
      W.berkas = p; W.ocr = null; W.id_berkas = '';
      K2.toast('Membaca tagihan dengan OCR…');
      const j = await K2.api('ocrTagihan', p, { tulis: true });
      W.ocr = j.data; W.id_berkas = j.data.id_berkas;
      if (j.data.nominal) W.total = String(j.data.nominal);
    } catch (e) { K2.toast(e.message, true); }
    if (location.hash.indexOf('#/tagihan') === 0) gambarWizard(view);
  }
  const wv = () => document.getElementById('view');
  ACT.wjenis = (b) => { W.jenis = b.dataset.v; if (W.jenis === 'Sampah') { W.berkas = null; W.id_berkas = ''; W.ocr = null; } gambarWizard(wv()); };
  ACT.wlanjut1 = () => { W.langkah = 2; gambarWizard(wv()); };
  ACT.wpilih = (b) => { W.total = b.dataset.v; gambarWizard(wv()); };
  ACT.wkembali = () => { if (W.langkah === 2 && W.idUbah) { W = null; location.hash = '#/tagihan'; return; } W.langkah -= 1; gambarWizard(wv()); };
  ACT.wlanjut2 = (b) => {
    W.total = document.getElementById('wt').value; W.periode = document.getElementById('wp').value;
    W.jatuh_tempo = document.getElementById('wj').value; W.keterangan = document.getElementById('wk').value;
    if (!(Number(W.total) > 0)) return K2.toast('Nominal harus lebih dari 0.', true);
    if (!/^\d{4}-\d{2}$/.test(W.periode)) return K2.toast('Pilih periode tagihan.', true);
    if (!W.jatuh_tempo) return K2.toast('Pilih tanggal jatuh tempo.', true);
    K2.sibuk(b, async () => { W.bagi = (await K2.api('pratinjauBagi', { total: Number(W.total), periode: W.periode })).data; W.langkah = 3; gambarWizard(wv()); });
  };
  ACT.wsimpan = (b) => K2.sibuk(b, async () => {
    const j = await K2.api('simpanTagihan', { id: W.idUbah || undefined, jenis: W.jenis, periode: W.periode, total: Number(W.total), jatuh_tempo: W.jatuh_tempo, keterangan: W.keterangan, id_berkas: W.id_berkas, terbitkan: b.dataset.t === '1' }, { tulis: true });
    K2.toast(b.dataset.t === '1' ? 'Tagihan diterbitkan.' : 'Draf tersimpan.');
    W = null; location.hash = '#/tagihan'; await K2.segarkan();
  });
})();
