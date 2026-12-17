/* Tampilan: Bayar, Verifikasi, Riwayat & Struk, Laporan, Pengaturan, Cek Struk */
(function () {
  'use strict';
  const { S, V, ACT, esc, ikon, rp, badge } = K2;
  const D = () => S.data;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- Bantu: kelompok pembayaran ---------- */
  function petaRincian() {
    const m = {};
    D().tagihan.forEach((t) => t.rincian.forEach((r) => { m[r.id] = { t, r }; }));
    return m;
  }
  function grupPembayaran() {
    const peta = petaRincian(), g = {};
    D().pembayaran.forEach((p) => {
      const x = g[p.id_grup] = g[p.id_grup] || { id: p.id_grup, id_pengguna: p.id_pengguna, status: p.status, metode: p.metode, waktu: p.waktu, no_struk: p.no_struk, alasan: p.alasan_tolak, bukti: p.id_bukti, kedaluwarsa: p.kedaluwarsa, items: [], total: 0 };
      const m = peta[p.id_rincian];
      x.items.push(m ? `${m.t.jenis} • ${K2.periodeS(m.t.periode)}` : '—');
      x.total += p.jumlah;
    });
    return Object.keys(g).map((k) => g[k]).sort((a, b) => (a.waktu < b.waktu ? 1 : -1));
  }
  K2.grupPembayaran = grupPembayaran;

  /* ======================= BAYAR ======================= */
  const B = { sel: {}, mode: 'manual', manual: 'QRIS_STATIS', berkas: null, qr: null };
  function bukaBayar() {
    const out = [];
    D().tagihan.forEach((t) => { if (t.status !== 'Terbit') return; const r = t.rincian.find((x) => x.id_pengguna === S.user.id); if (r && r.status === 'Belum Bayar') out.push({ t, r }); });
    return out.sort((a, b) => (a.t.jatuh_tempo < b.t.jatuh_tempo ? -1 : 1));
  }
  V.bayar = function (el) {
    const buka = bukaBayar(), st = D().pengaturan;
    Object.keys(B.sel).forEach((k) => { if (!buka.find((x) => x.r.id === k)) delete B.sel[k]; });
    const grup = grupPembayaran().filter((g) => g.id_pengguna === S.user.id);
    const aktif = grup.find((g) => g.status === 'Menunggu Pembayaran' && new Date(g.kedaluwarsa) > new Date());
    const total = buka.filter((x) => B.sel[x.r.id]).reduce((s, x) => s + x.r.jumlah, 0);
    const otoOk = st.midtrans_aktif === 'Y' && st.midtrans_siap;
    const status = grup.slice(0, 4).map((g) => {
      const isi = g.items.join(', ') + ' • ' + rp(g.total);
      if (g.status === 'Menunggu Verifikasi') return `<div class="alert warn">${ikon('clock')}<div><p class="t">Menunggu Verifikasi</p><p class="sm">Bukti transfer telah dikirim (${esc(isi)}). Pengelola lain akan memeriksa mutasi rekening.</p></div></div>`;
      if (g.status === 'Lunas') return `<div class="alert ok">${ikon('check-circle')}<div><p class="t">Pembayaran Lunas</p><p class="sm">${esc(isi)} • Struk ${esc(g.no_struk)}</p><button class="link" data-act="struk" data-id="${g.id}">Lihat Struk</button></div></div>`;
      if (g.status === 'Ditolak') return `<div class="alert bad">${ikon('x-circle')}<div><p class="t">Bukti Ditolak</p><p class="sm">${esc(isi)}<br>Alasan: ${esc(g.alasan)}</p><p class="sm">Pilih tagihan di bawah dan unggah ulang bukti.</p></div></div>`;
      return '';
    }).join('');
    el.innerHTML = `<div class="page" style="max-width:820px">${K2.head('Bayar Tagihan', 'Pilih tagihan yang belum lunas lalu selesaikan pembayaran')}
      ${aktif ? '<div id="qrpanel"></div>' : ''}
      ${status}
      ${buka.length ? `<section class="card flat col g16"><h2 class="t16">Tagihan Belum Bayar</h2>
        <div class="col g8">${buka.map((x) => `<label class="check"><input type="checkbox" data-sel="${x.r.id}" ${B.sel[x.r.id] ? 'checked' : ''} ${aktif ? 'disabled' : ''}><div class="grow"><p class="md">${esc(x.t.jenis)} • ${K2.periode(x.t.periode)}</p><p class="muted sm">Jatuh tempo ${K2.tgl(x.t.jatuh_tempo)}${x.t.jatuh_tempo < K2.hariIni() ? ' • <span class="c-bad">Terlambat</span>' : ''}</p></div><span class="t16 tnum">${rp(x.r.jumlah)}</span></label>`).join('')}</div>
        <div class="between sep"><span class="t16">Total Bayar</span><span class="d44 tnum" style="font-size:28px;line-height:34px">${rp(total)}</span></div></section>
        ${aktif ? '' : `<section class="card flat col g16"><div class="seg" role="tablist" aria-label="Metode pembayaran"><button role="tab" class="${B.mode === 'manual' ? 'on' : ''}" data-act="bmode" data-v="manual">QRIS / Transfer</button><button role="tab" class="${B.mode === 'oto' ? 'on' : ''}" data-act="bmode" data-v="oto" ${otoOk ? '' : 'disabled'} title="${otoOk ? '' : 'Dimatikan oleh Admin'}">QRIS Otomatis</button></div>
          ${B.mode === 'manual' ? panelManual(st, total) : panelOto(total)}</section>`}`
        : `<div class="card flat col g16" style="align-items:center;text-align:center;padding:48px 16px">${ikon('party-popper', 'c-pri')}<p class="t16">Semua tagihan Anda sudah beres</p><p class="muted">Tidak ada tagihan yang menunggu dibayar.</p></div>`}</div>`;
    el.querySelectorAll('[data-sel]').forEach((c) => c.addEventListener('change', () => { if (c.checked) B.sel[c.dataset.sel] = 1; else delete B.sel[c.dataset.sel]; V.bayar(el); K2.icons(); }));
    const f = $('#bukti'); if (f) f.onchange = async () => { try { B.berkas = await K2.bacaBerkas(f.files[0]); $('#bnama').textContent = B.berkas.nama; } catch (e) { K2.toast(e.message, true); f.value = ''; } };
    if (B.mode === 'manual' && !aktif && st.qris_statis_id && B.manual === 'QRIS_STATIS') K2.muatBerkasSrc(st.qris_statis_id).then((src) => { const i = $('#qrisimg'); if (i) i.src = src; }).catch(() => {});
    if (aktif) tampilQr(aktif);
  };
  function panelManual(st, total) {
    const rek = st.no_rekening ? `<div class="copy"><div><p class="muted sm">${esc(st.nama_bank)} a.n. ${esc(st.atas_nama)}</p><p class="t16 tnum">${esc(st.no_rekening)}</p></div><button class="btn sm" data-act="salin" data-v="${esc(st.no_rekening)}">${ikon('copy')}Salin</button></div>` : `<div class="alert warn">${ikon('alert-triangle')}<span>Nomor rekening belum diatur Admin.</span></div>`;
    return `<div class="seg"><button class="${B.manual === 'QRIS_STATIS' ? 'on' : ''}" data-act="bmanual" data-v="QRIS_STATIS">QRIS Kas Mess K2</button><button class="${B.manual === 'TRANSFER' ? 'on' : ''}" data-act="bmanual" data-v="TRANSFER">Transfer Bank</button></div>
      ${B.manual === 'QRIS_STATIS' ? (st.qris_statis_id ? `<div class="col g8" style="align-items:center"><div class="qrbox"><img id="qrisimg" alt="QRIS Kas Mess K2" width="220" height="220"></div><p class="muted sm">Pindai, masukkan nominal <b class="tnum">${rp(total)}</b>, lalu unggah bukti.</p></div>` : `<div class="alert warn">${ikon('alert-triangle')}<span>QRIS statis belum diunggah Admin. Gunakan transfer bank.</span></div>`) : ''}
      ${rek}
      <div class="field"><label>Unggah Bukti Transfer</label><label class="drop" style="padding:20px">${ikon('image-plus')}<span id="bnama" class="md">${B.berkas ? esc(B.berkas.nama) : 'Pilih foto atau PDF bukti (maks. 5 MB)'}</span><input type="file" id="bukti" accept="image/jpeg,image/png,image/webp,application/pdf" hidden></label></div>
      <button class="btn primary" data-act="kirimBukti" ${total ? '' : 'disabled'}>${ikon('send')}Kirim Bukti</button>`;
  }
  function panelOto(total) {
    return `<div class="alert info">${ikon('info')}<span>QR dibuat sesuai nominal dan berlaku ${15} menit. Setelah dibayar, status otomatis menjadi Lunas dan struk terbit.</span></div>
      <button class="btn primary" data-act="buatQris" ${total ? '' : 'disabled'}>${ikon('qr-code')}Buat QRIS ${total ? rp(total) : ''}</button>`;
  }
  ACT.bmode = (b) => { B.mode = b.dataset.v; V.bayar($('#view')); K2.icons(); };
  ACT.bmanual = (b) => { B.manual = b.dataset.v; V.bayar($('#view')); K2.icons(); };
  ACT.salin = (b) => K2.salin(b.dataset.v);
  ACT.kirimBukti = (b) => K2.sibuk(b, async () => {
    const ids = Object.keys(B.sel);
    if (!ids.length) throw new Error('Pilih minimal satu tagihan.');
    if (!B.berkas) throw new Error('Unggah bukti pembayaran terlebih dulu.');
    await K2.api('kirimBukti', { rincianIds: ids, metode: B.manual, nama: B.berkas.nama, mime: B.berkas.mime, base64: B.berkas.base64 }, { tulis: true });
    B.sel = {}; B.berkas = null;
    K2.toast('Bukti terkirim. Menunggu verifikasi.');
    await K2.segarkan();
  });
  ACT.buatQris = (b) => K2.sibuk(b, async () => {
    const j = await K2.api('mulaiQris', { rincianIds: Object.keys(B.sel) }, { tulis: true });
    K2.lsSet('k2_qr_' + j.data.id_grup, j.data.qr_string);
    B.sel = {};
    await K2.segarkan();
  });
  async function tampilQr(g) {
    const box = $('#qrpanel'); if (!box) return;
    const qs = K2.lsGet('k2_qr_' + g.id);
    box.innerHTML = `<section class="card hero col g16" style="align-items:center;text-align:center"><div class="row">${ikon('qr-code', 'c-pri')}<h2 class="t16">Pindai untuk membayar ${rp(g.total)}</h2></div>
      <div class="qrbox" id="qrbox">${qs ? '' : '<div class="sk" style="width:220px;height:220px"></div>'}</div>
      <p class="muted">Kedaluwarsa dalam <b class="t18 c-warn tnum" id="hitung">--:--</b></p>
      <div class="row wrap" style="justify-content:center"><button class="btn primary" data-act="cekQr" data-id="${g.id}">${ikon('refresh-cw')}Cek Status</button><button class="btn danger" data-act="batalQr" data-id="${g.id}">Batalkan</button></div>
      <p class="muted sm">${qs ? 'Status dicek otomatis tiap 10 detik selama halaman ini terbuka.' : 'QR tidak tersimpan di perangkat ini. Batalkan lalu buat QR baru.'}</p></section>`;
    K2.icons();
    if (qs) { try { await K2.muatLib(K2.QR_LIB); $('#qrbox').innerHTML = K2.qrSvg(qs); } catch (e) { K2.toast(e.message, true); } }
    let tick = 0;
    const hitung = () => { const s = Math.max(0, Math.floor((new Date(g.kedaluwarsa) - new Date()) / 1000)); const h = $('#hitung'); if (h) h.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); return s; };
    hitung();
    K2.poll(async () => {
      const s = hitung(); tick++;
      if (s <= 0 || tick % 10 === 0) cekQr(g.id, true);
    }, 1000);
  }
  async function cekQr(id, senyap) {
    try {
      const r = (await K2.api('cekStatus', { idGrup: id }, { tulis: true })).data;
      if (r.status !== 'Menunggu Pembayaran') {
        K2.stopPoll(); K2.lsDel('k2_qr_' + id);
        K2.toast(r.status === 'Lunas' ? 'Pembayaran berhasil. Struk terbit.' : 'QR ' + r.status.toLowerCase() + '. Tagihan kembali Belum Bayar.', r.status !== 'Lunas');
        await K2.segarkan();
      } else if (!senyap) K2.toast('Belum ada pembayaran masuk.');
    } catch (e) { if (!senyap) K2.toast(e.message, true); }
  }
  ACT.cekQr = (b) => K2.sibuk(b, () => cekQr(b.dataset.id, false));
  ACT.batalQr = (b) => K2.sibuk(b, async () => { await K2.api('batalQris', { idGrup: b.dataset.id }, { tulis: true }); K2.stopPoll(); K2.lsDel('k2_qr_' + b.dataset.id); K2.toast('QR dibatalkan.'); await K2.segarkan(); });

  /* ======================= VERIFIKASI ======================= */
  V.verifikasi = function (el) {
    const antri = grupPembayaran().filter((g) => g.status === 'Menunggu Verifikasi');
    const kartu = antri.map((g) => {
      const u = K2.user(g.id_pengguna), sendiri = g.id_pengguna === S.user.id;
      return `<article class="card col g16"><div class="between wrap"><div class="row g16"><div class="avatar" style="background:${esc(u.warna)}26;color:${esc(u.warna)}">${esc(u.nama[0])}</div><div><p class="t16">${esc(u.nama)}${sendiri ? ' (Anda)' : ''}</p><p class="muted sm">${esc(g.items.join(', '))} • ${K2.tglJam(g.waktu)}</p></div></div><div class="right"><p class="t18 tnum">${rp(g.total)}</p><p class="muted sm">${K2.metode(g.metode)}</p></div></div>
        ${g.bukti ? `<button class="btn sm ghost" style="align-self:flex-start" data-act="berkas" data-id="${g.bukti}">${ikon('image')}Lihat Bukti Transfer</button>` : ''}
        ${sendiri ? `<div class="alert warn">${ikon('lock')}<span>Anda tidak dapat memverifikasi bukti pembayaran sendiri. Menunggu pengelola lain.</span></div>` : `<div class="alert info">${ikon('search')}<span>Cocokkan nominal <b class="tnum">${rp(g.total)}</b> dengan mutasi rekening kas mess sebelum menyetujui.</span></div>`}
        <div class="row wrap"><button class="btn primary" data-act="setujui" data-id="${g.id}" ${sendiri ? 'disabled' : ''}>${ikon('check')}Setujui</button><button class="btn danger" data-act="tolak" data-id="${g.id}" ${sendiri ? 'disabled' : ''}>${ikon('x')}Tolak</button></div></article>`;
    }).join('');
    el.innerHTML = `<div class="page" style="max-width:820px">${K2.head('Verifikasi Bukti Bayar', 'Cocokkan bukti transfer penghuni dengan mutasi rekening kas mess')}${kartu || `<div class="card flat col g16" style="align-items:center;text-align:center;padding:48px 16px">${ikon('shield-check', 'c-pri')}<p class="t16">Tidak ada bukti yang menunggu</p><p class="muted">Semua pembayaran sudah diverifikasi.</p></div>`}</div>`;
  };
  ACT.setujui = (b) => { if (!confirm('Setujui pembayaran ini? Struk akan terbit.')) return; K2.sibuk(b, async () => { await K2.api('verifikasi', { idGrup: b.dataset.id, setuju: true }, { tulis: true }); K2.toast('Pembayaran disetujui. Struk terbit.'); await K2.segarkan(); }); };
  ACT.tolak = (b) => {
    const m = K2.modal(`<h2 class="t16">Tolak Bukti Pembayaran</h2><div class="field"><label for="al">Alasan Penolakan</label><textarea class="input" id="al" maxlength="200" placeholder="Contoh: Nominal pada bukti terpotong dan tidak terbaca"></textarea></div><div class="row" style="justify-content:flex-end"><button class="btn" data-act="tutup">Batal</button><button class="btn danger" id="kirimTolak">Kirim Penolakan</button></div>`);
    m.querySelector('#kirimTolak').onclick = (e) => K2.sibuk(e.currentTarget, async () => {
      const alasan = m.querySelector('#al').value.trim();
      if (alasan.length < 3) throw new Error('Alasan penolakan wajib diisi.');
      await K2.api('verifikasi', { idGrup: b.dataset.id, setuju: false, alasan }, { tulis: true });
      K2.tutupModal(); K2.toast('Bukti ditolak.'); await K2.segarkan();
    });
  };

  /* ======================= RIWAYAT & STRUK ======================= */
  const RF = { penghuni: '', metode: '', status: '' };
  V.riwayat = function (el) {
    const semua = grupPembayaran();
    const rows = semua.filter((g) => (!RF.penghuni || g.id_pengguna === RF.penghuni) && (!RF.metode || g.metode === RF.metode) && (!RF.status || g.status === RF.status));
    const terbaru = semua.find((g) => g.status === 'Lunas' && g.id_pengguna === S.user.id) || semua.find((g) => g.status === 'Lunas');
    const o = (v, l, c) => `<option value="${esc(v)}" ${c === v ? 'selected' : ''}>${esc(l)}</option>`;
    const aksi = (g) => (g.status === 'Lunas' ? `<button class="btn sm" data-act="struk" data-id="${g.id}">Lihat Struk</button>${K2.isAdmin() ? `<button class="btn sm danger" data-act="koreksi" data-id="${g.id}">Koreksi</button>` : ''}` : '<span class="muted sm">Belum terbit</span>');
    const tbl = rows.map((g) => `<tr><td class="tnum">${esc(g.no_struk || '—')}</td><td>${esc(K2.user(g.id_pengguna).nama)}</td><td>${esc(g.items.join(', '))}</td><td class="tnum">${rp(g.total)}</td><td>${K2.tgl(g.waktu)}</td><td>${badge(g.status)}</td><td><div class="row wrap">${aksi(g)}</div></td></tr>`).join('');
    const mob = rows.map((g) => `<div class="mcard"><div class="between"><div><p class="md">${esc(K2.user(g.id_pengguna).nama)}</p><p class="muted sm">${esc(g.items.join(', '))}</p></div>${badge(g.status)}</div><div class="between"><span class="t18 tnum">${rp(g.total)}</span><span class="muted sm">${K2.tgl(g.waktu)} • ${K2.metode(g.metode)}</span></div><p class="muted sm tnum">${esc(g.no_struk || 'Struk belum terbit')}</p><div class="row wrap">${aksi(g)}</div></div>`).join('');
    el.innerHTML = `<div class="page">${K2.head('Riwayat & Struk', 'Daftar pembayaran yang telah dicatat beserta struk digital resmi', terbaru ? `<button class="btn" data-act="struk" data-id="${terbaru.id}">${ikon('receipt')}Buka Struk Terbaru</button>` : '')}
      <div class="filters" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="field"><label for="rp">Penghuni</label><select class="input" id="rp" data-rf="penghuni">${o('', 'Semua Penghuni', RF.penghuni)}${D().users.map((u) => o(u.id, u.nama, RF.penghuni)).join('')}</select></div>
      <div class="field"><label for="rm">Metode</label><select class="input" id="rm" data-rf="metode">${o('', 'Semua Metode', RF.metode)}${o('QRIS_STATIS', 'QRIS Statis', RF.metode)}${o('TRANSFER', 'Transfer Bank', RF.metode)}${o('QRIS_DINAMIS', 'QRIS Otomatis', RF.metode)}</select></div>
      <div class="field"><label for="rs">Status</label><select class="input" id="rs" data-rf="status">${['', 'Lunas', 'Menunggu Verifikasi', 'Menunggu Pembayaran', 'Ditolak', 'Kedaluwarsa', 'Dibatalkan', 'Dikoreksi'].map((s) => o(s, s || 'Semua Status', RF.status)).join('')}</select></div></div>
      ${rows.length ? `<div class="only-d tablewrap"><table><thead><tr><th>No. Struk</th><th>Penghuni</th><th>Tagihan</th><th>Nominal</th><th>Tanggal</th><th>Status</th><th>Struk</th></tr></thead><tbody>${tbl}</tbody></table></div><div class="only-m">${mob}</div>` : `<div class="card flat col g16" style="align-items:center;text-align:center;padding:48px 16px">${ikon('receipt', 'muted')}<p class="t16">Belum ada pembayaran</p></div>`}</div>`;
    el.querySelectorAll('[data-rf]').forEach((s) => s.addEventListener('change', () => { RF[s.dataset.rf] = s.value; V.riwayat(el); K2.icons(); }));
  };
  const urlCek = (s) => location.href.split('#')[0] + '#/cek?no=' + encodeURIComponent(s.no_struk) + '&sig=' + encodeURIComponent(s.sig);
  ACT.struk = (b) => K2.sibuk(b, async () => {
    const s = (await K2.api('getStruk', { idGrup: b.dataset.id })).data;
    await K2.muatLib(K2.QR_LIB);
    const ref = s.referensi ? 'ID Transaksi' : 'Diverifikasi oleh', refv = s.referensi || s.verifikator || '—';
    const m = K2.modal(`<div class="between"><h2 class="t16">Struk Pembayaran</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${ikon('x')}</button></div>
      <div class="receipt" id="struk"><div style="text-align:center"><h3>STRUK PEMBAYARAN RESMI</h3><p style="font-size:12px;color:#64748B">Mess Billing System K2</p></div>
        <div class="line"><span>Nomor Struk</span><b class="tnum">${esc(s.no_struk)}</b></div><div class="line"><span>Nama Penghuni</span><b>${esc(s.nama)}</b></div>
        ${s.item.map((i) => `<div class="line"><span>${esc(i.jenis)} • ${K2.periode(i.periode)}</span><b class="tnum">${rp(i.jumlah)}</b></div>`).join('')}
        <div class="line"><span>Tanggal Bayar</span><b>${K2.tglJam(s.waktu)}</b></div><div class="line"><span>Metode</span><b>${K2.metode(s.metode)}</b></div><div class="line"><span>${ref}</span><b>${esc(refv)}</b></div>
        <p style="text-align:center;font-size:12px;color:#64748B;margin-top:4px">Total Lunas</p><p class="tot tnum">${rp(s.total)}</p>
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:110px;height:110px">${K2.qrSvg(urlCek(s))}</div><p style="font-size:11px;color:#64748B;text-align:center">Pindai QR untuk verifikasi keaslian struk secara publik.</p></div></div>
      <button class="btn primary" id="unduh">${ikon('download')}Unduh PDF</button>`, false);
    m.querySelector('#unduh').onclick = (e) => K2.sibuk(e.currentTarget, () => unduhStruk(s));
  });
  async function unduhStruk(s) {
    await Promise.all([K2.muatLib(K2.JSPDF), K2.muatLib(K2.QR_LIB)]);
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a5' });
    const w = 148, x0 = 14; let y = 20;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('STRUK PEMBAYARAN RESMI', w / 2, y, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(100); doc.text('Mess Billing System K2', w / 2, y + 6, { align: 'center' }); y += 18;
    const baris = (k, v, tebal) => { doc.setTextColor(100); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(k, x0, y); doc.setTextColor(15, 23, 42); doc.setFont('helvetica', tebal ? 'bold' : 'normal'); doc.text(String(v), w - x0, y, { align: 'right' }); doc.setDrawColor(203, 213, 225); doc.setLineDashPattern([1, 1], 0); doc.line(x0, y + 2, w - x0, y + 2); y += 8; };
    baris('Nomor Struk', s.no_struk, true); baris('Nama Penghuni', s.nama, true);
    s.item.forEach((i) => baris(i.jenis + ' - ' + K2.periode(i.periode), rp(i.jumlah), true));
    baris('Tanggal Bayar', K2.tglJam(s.waktu)); baris('Metode', K2.metode(s.metode));
    baris(s.referensi ? 'ID Transaksi' : 'Diverifikasi oleh', s.referensi || s.verifikator || '-');
    y += 4; doc.setTextColor(100); doc.setFontSize(9); doc.text('Total Lunas', w / 2, y, { align: 'center' }); y += 9;
    doc.setTextColor(15, 23, 42); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(rp(s.total), w / 2, y, { align: 'center' }); y += 10;
    const q = window.qrcode(0, 'M'); q.addData(urlCek(s)); q.make();
    const n = q.getModuleCount(), sel = 32 / n, qx = (w - 32) / 2;
    doc.setFillColor(0, 0, 0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) doc.rect(qx + c * sel, y + r * sel, sel + 0.02, sel + 0.02, 'F');
    y += 38; doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100);
    doc.text('Pindai QR untuk verifikasi keaslian struk secara publik.', w / 2, y, { align: 'center' });
    doc.save('Struk-' + s.no_struk + '.pdf');
  }
  ACT.koreksi = (b) => {
    const m = K2.modal(`<h2 class="t16">Koreksi Transaksi Lunas</h2><div class="alert warn">${ikon('alert-triangle')}<span>Tagihan kembali menjadi Belum Bayar dan struk lama tidak berlaku lagi. Tindakan ini dicatat di log audit.</span></div><div class="field"><label for="kc">Catatan koreksi (wajib)</label><textarea class="input" id="kc" maxlength="200"></textarea></div><div class="row" style="justify-content:flex-end"><button class="btn" data-act="tutup">Batal</button><button class="btn danger" id="kok">Koreksi Transaksi</button></div>`);
    m.querySelector('#kok').onclick = (e) => K2.sibuk(e.currentTarget, async () => {
      const catatan = m.querySelector('#kc').value.trim();
      if (catatan.length < 3) throw new Error('Catatan koreksi wajib diisi.');
      await K2.api('koreksiPembayaran', { idGrup: b.dataset.id, catatan }, { tulis: true });
      K2.tutupModal(); K2.toast('Transaksi dikoreksi.'); await K2.segarkan();
    });
  };

  /* ======================= LAPORAN ======================= */
  const L = { mode: 'bulan', periode: '', data: null, f: { penghuni: '', jenis: '', tipe: '' } };
  function opsiPeriode() {
    const now = K2.hariIni().slice(0, 7), o = [];
    for (let i = 0; i < 12; i++) { const d = new Date(+now.slice(0, 4), +now.slice(5, 7) - 1 - i, 1); o.push(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2)); }
    return o;
  }
  V.laporan = async function (el) {
    if (!L.periode) L.periode = K2.hariIni().slice(0, 7);
    if (!L.data) { el.innerHTML = K2.skeleton(); try { L.data = (await K2.api('laporan', { mode: L.mode, periode: L.periode })).data; } catch (e) { K2.toast(e.message, true); return; } if (location.hash !== '#/laporan') return; }
    const d = L.data;
    const per = opsiPeriode(), tahun = L.periode.slice(0, 4);
    const sel = L.mode === 'tahun' ? 'T' + tahun : L.periode;
    const buku = d.buku.filter((b) => (!L.f.penghuni || b.penghuni === L.f.penghuni) && (!L.f.jenis || b.jenis === L.f.jenis) && (!L.f.tipe || b.tipe === L.f.tipe));
    const mx = Math.max(1, ...d.arus.map((a) => Math.max(a.pemasukan, a.pengeluaran)));
    const o = (v, l, c) => `<option value="${esc(v)}" ${c === v ? 'selected' : ''}>${esc(l)}</option>`;
    const jenisList = Array.from(new Set(d.buku.map((b) => b.jenis).filter(Boolean)));
    const kartu = (t, v, s, ic, cls) => `<article class="card"><div class="between" style="align-items:flex-start"><div class="col g4"><span class="muted md">${t}</span><span class="h24 tnum ${cls || ''}">${rp(v)}</span><span class="muted sm">${s}</span></div><div class="ibox">${ikon(ic)}</div></div></article>`;
    const tipeCls = { Pemasukan: 'ledger-in', Pengeluaran: 'ledger-out', Tunggakan: 'c-warn' };
    const tbl = buku.map((b) => `<tr><td>${K2.tgl(b.tanggal)}</td><td>${esc(b.keterangan)}</td><td>${b.tipe === 'Tunggakan' ? badge(b.status) : esc(b.tipe)}</td><td class="tnum right ${tipeCls[b.tipe]}">${b.tipe === 'Pemasukan' ? '+' : (b.tipe === 'Pengeluaran' ? '-' : '')}${rp(b.jumlah)}</td></tr>`).join('');
    const mob = buku.map((b) => `<div class="mcard"><div class="between"><span class="muted sm">${K2.tgl(b.tanggal)}</span><span class="md ${tipeCls[b.tipe]}">${esc(b.tipe)}</span></div><p>${esc(b.keterangan)}</p><p class="t16 tnum ${tipeCls[b.tipe]}">${b.tipe === 'Pemasukan' ? '+' : (b.tipe === 'Pengeluaran' ? '-' : '')}${rp(b.jumlah)}</p></div>`).join('');
    el.innerHTML = `<div class="page">${K2.head('Laporan Keuangan', 'Rekap kas mess, pengeluaran operasional, dan tunggakan bulanan', `<select class="input" id="lp" aria-label="Periode laporan" style="width:auto">${per.map((p) => o(p, K2.periode(p), sel)).join('')}${o('T' + tahun, 'Tahun ' + tahun, sel)}</select><button class="btn" data-act="lapPdf">${ikon('file-down')}Unduh PDF</button><button class="btn" data-act="lapXls">${ikon('file-spreadsheet')}Unduh Excel</button><button class="btn primary" data-act="pengeluaran">${ikon('plus')}Catat Pengeluaran</button>`)}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${kartu('Pemasukan', d.pemasukan, d.jumlah_pembayaran + ' pembayaran lunas', 'arrow-down-left', 'c-ok')}${kartu('Pengeluaran', d.pengeluaran, 'PLN, sampah & biaya QRIS', 'arrow-up-right', 'c-bad')}${kartu('Saldo Kas', d.saldo_kas, 'Per ' + K2.tgl(d.per_tanggal), 'landmark', 'c-pri')}${kartu('Tunggakan', d.tunggakan, d.penghuni_menunggak + ' penghuni belum lunas', 'alert-circle', 'c-warn')}</div>
      <article class="card col g16"><div class="between"><h2 class="t16">Arus Kas ${d.mode === 'tahun' ? '12 Bulan' : '4 Bulan'}</h2><div class="legend"><span class="row"><span class="dot" style="background:#14EBA3"></span>Pemasukan</span><span class="row"><span class="dot" style="background:#F97316"></span>Pengeluaran</span></div></div>
        <div class="cash" style="grid-template-columns:repeat(${d.arus.length},1fr)" role="img" aria-label="Grafik arus kas">${d.arus.map((a) => `<div title="${K2.periode(a.periode)}: masuk ${rp(a.pemasukan)}, keluar ${rp(a.pengeluaran)}"><div class="pair"><i style="height:${Math.max(2, a.pemasukan / mx * 100)}%;background:#14EBA3"></i><i style="height:${Math.max(2, a.pengeluaran / mx * 100)}%;background:#F97316"></i></div><span class="muted sm">${K2.periodeS(a.periode).slice(0, 3)}</span></div>`).join('')}</div></article>
      <div class="filters" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="field"><label for="lf1">Penghuni</label><select class="input" id="lf1" data-lf="penghuni">${o('', 'Semua Penghuni', L.f.penghuni)}${D().users.map((u) => o(u.nama, u.nama, L.f.penghuni)).join('')}</select></div>
      <div class="field"><label for="lf2">Jenis</label><select class="input" id="lf2" data-lf="jenis">${o('', 'Semua Jenis', L.f.jenis)}${jenisList.map((j) => o(j, j, L.f.jenis)).join('')}</select></div>
      <div class="field"><label for="lf3">Tipe / Status</label><select class="input" id="lf3" data-lf="tipe">${o('', 'Semua', L.f.tipe)}${['Pemasukan', 'Pengeluaran', 'Tunggakan'].map((j) => o(j, j, L.f.tipe)).join('')}</select></div></div>
      ${buku.length ? `<div class="only-d tablewrap"><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Tipe</th><th class="right">Nominal</th></tr></thead><tbody>${tbl}</tbody></table></div><div class="only-m">${mob}</div>` : `<div class="card flat" style="text-align:center;padding:32px" ><p class="muted">Tidak ada transaksi untuk filter ini.</p></div>`}</div>`;
    K2.icons();
    el.querySelector('#lp').onchange = async (e) => { const v = e.target.value; if (v[0] === 'T') { L.mode = 'tahun'; L.periode = v.slice(1) + '-12'; } else { L.mode = 'bulan'; L.periode = v; } L.data = null; V.laporan(el); };
    el.querySelectorAll('[data-lf]').forEach((s) => s.addEventListener('change', () => { L.f[s.dataset.lf] = s.value; V.laporan(el); }));
  };
  ACT.pengeluaran = () => {
    const kat = ['Bayar PLN', 'Bayar Sampah', 'Operasional Kas', 'Biaya Admin QRIS', 'Kebersihan Mess', 'Lainnya'];
    const m = K2.modal(`<div class="between"><h2 class="t16">Catat Pengeluaran</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${ikon('x')}</button></div>
      <div class="field"><label for="xk">Kategori</label><select class="input" id="xk">${kat.map((k) => `<option>${k}</option>`).join('')}</select></div>
      <div class="field"><label for="xt">Tanggal</label><input class="input" type="date" id="xt" value="${K2.hariIni()}"></div>
      <div class="field"><label for="xe">Keterangan</label><input class="input" id="xe" maxlength="200"></div>
      <div class="field"><label for="xj">Nominal (Rp)</label><input class="input tnum" id="xj" inputmode="numeric"></div>
      <div class="field"><label for="xb">Bukti (opsional)</label><input class="input" type="file" id="xb" accept="image/jpeg,image/png,image/webp,application/pdf"></div>
      <button class="btn primary" id="xs">Simpan Pengeluaran</button>`);
    m.querySelector('#xj').oninput = (e) => { e.target.value = e.target.value.replace(/\D/g, ''); };
    m.querySelector('#xs').onclick = (e) => K2.sibuk(e.currentTarget, async () => {
      const f = m.querySelector('#xb').files[0], p = f ? await K2.bacaBerkas(f) : {};
      await K2.api('catatPengeluaran', { kategori: m.querySelector('#xk').value, tanggal: m.querySelector('#xt').value, keterangan: m.querySelector('#xe').value, jumlah: Number(m.querySelector('#xj').value), nama: p.nama, mime: p.mime, base64: p.base64 }, { tulis: true });
      K2.tutupModal(); K2.toast('Pengeluaran dicatat.'); L.data = null; K2.render();
    });
  };
  const judulLap = () => 'Laporan Keuangan Mess K2 - ' + (L.data.mode === 'tahun' ? 'Tahun ' + L.data.periode.slice(0, 4) : K2.periode(L.data.periode));
  ACT.lapPdf = (b) => K2.sibuk(b, async () => {
    await K2.muatLib(K2.JSPDF); await K2.muatLib(K2.AUTOTABLE);
    const d = L.data, doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.setFontSize(14); doc.text(judulLap(), 14, 16);
    doc.autoTable({ startY: 22, head: [['Ringkasan', 'Nominal']], body: [['Pemasukan', rp(d.pemasukan)], ['Pengeluaran', rp(d.pengeluaran)], ['Saldo Kas (per ' + K2.tgl(d.per_tanggal) + ')', rp(d.saldo_kas)], ['Tunggakan', rp(d.tunggakan)]], theme: 'grid', headStyles: { fillColor: [16, 23, 41] } });
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 8, head: [['Tanggal', 'Keterangan', 'Tipe', 'Nominal']], body: d.buku.map((x) => [K2.tgl(x.tanggal), x.keterangan, x.tipe === 'Tunggakan' ? 'Tunggakan (' + x.status + ')' : x.tipe, rp(x.jumlah)]), theme: 'striped', headStyles: { fillColor: [19, 115, 96] }, columnStyles: { 3: { halign: 'right' } } });
    doc.save(judulLap().replace(/\s+/g, '_') + '.pdf');
  });
  ACT.lapXls = (b) => K2.sibuk(b, async () => {
    await K2.muatLib(K2.XLSX);
    const d = L.data, X = window.XLSX, wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([[judulLap()], [], ['Pemasukan', d.pemasukan], ['Pengeluaran', d.pengeluaran], ['Saldo Kas', d.saldo_kas], ['Tunggakan', d.tunggakan], [], ['Periode', 'Pemasukan', 'Pengeluaran']].concat(d.arus.map((a) => [a.periode, a.pemasukan, a.pengeluaran]))), 'Ringkasan');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Tanggal', 'Keterangan', 'Tipe', 'Status', 'Penghuni', 'Jenis', 'Nominal']].concat(d.buku.map((x) => [x.tanggal, x.keterangan, x.tipe, x.status, x.penghuni, x.jenis, x.jumlah]))), 'Buku Kas');
    X.writeFile(wb, judulLap().replace(/\s+/g, '_') + '.xlsx');
  });

  /* ======================= PENGATURAN ======================= */
  V.pengaturan = function (el) {
    const st = D().pengaturan, adm = K2.isAdmin();
    const f = (id, l, v, tipe, extra) => `<div class="field"><label for="${id}">${l}</label><input class="input" id="${id}" type="${tipe || 'text'}" value="${esc(v)}" ${extra || ''}></div>`;
    const akun = `<section class="card flat col g16"><h2 class="t16">Akun Saya</h2><div class="row g16"><div class="avatar">${esc(S.user.nama[0])}</div><div><p class="md">${esc(S.user.nama)}</p><p class="muted sm">${esc(S.user.peran)} • @${esc(S.user.username)}</p></div></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${f('sl', 'Kata sandi lama', '', 'password', 'autocomplete="current-password"')}${f('sb', 'Kata sandi baru (min. 6)', '', 'password', 'autocomplete="new-password"')}</div><button class="btn" style="align-self:flex-start" data-act="ubahSandi">Ubah Kata Sandi</button></section>`;
    if (!adm) { el.innerHTML = `<div class="page" style="max-width:820px">${K2.head('Pengaturan', 'Akun Anda')}${akun}<div class="alert info">${ikon('info')}<span>Pengelolaan akun penghuni, rekening, dan pembayaran otomatis hanya untuk Admin.</span></div></div>`; return; }
    const us = D().users.map((u) => `<div class="person"><div class="row"><div class="avatar" style="background:${esc(u.warna)}26;color:${esc(u.warna)}">${esc(u.nama[0])}</div><div><p class="md">${esc(u.nama)} <span class="muted sm">@${esc(u.username)}</span></p><p class="muted sm">${esc(u.peran)} • ${esc(u.email || 'email belum diisi')}</p></div></div><button class="btn sm" data-act="editUser" data-id="${u.id}">Ubah</button></div>`).join('');
    el.innerHTML = `<div class="page" style="max-width:820px">${K2.head('Pengaturan', 'Kelola akun, rekening, dan pembayaran')}${akun}
      <section class="card flat col g8"><div class="between"><h2 class="t16">Penghuni & Akun</h2><button class="btn sm" data-act="editUser" data-id="">${ikon('user-plus')}Tambah</button></div>${us}</section>
      <section class="card flat col g16"><h2 class="t16">Rekening & QRIS Statis</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${f('pb', 'Nama bank', st.nama_bank)}${f('pr', 'Nomor rekening', st.no_rekening)}${f('pa', 'Atas nama', st.atas_nama)}</div>
        <div class="field"><label for="pq">Gambar QRIS statis (JPG/PNG, maks. 5 MB)</label><input class="input" type="file" id="pq" accept="image/jpeg,image/png,image/webp"><span class="muted sm">${st.qris_statis_id ? 'QRIS sudah terunggah. Pilih berkas baru untuk menggantinya.' : 'Belum ada QRIS.'}</span></div></section>
      <section class="card flat col g16"><h2 class="t16">Pembayaran Otomatis (Midtrans)</h2>
        <div class="alert ${st.midtrans_siap ? 'ok' : 'warn'}">${ikon(st.midtrans_siap ? 'check-circle' : 'alert-triangle')}<span>${st.midtrans_siap ? 'Server Key Midtrans sudah terpasang.' : 'Server Key belum terpasang. Isi MIDTRANS_SERVER_KEY di Script Properties (Project Settings) editor Apps Script.'}</span></div>
        <label class="check"><input type="checkbox" id="mo" ${st.midtrans_aktif === 'Y' ? 'checked' : ''}><div class="grow"><p class="md">Aktifkan QRIS Otomatis (Metode B)</p><p class="muted sm">Matikan bila Midtrans gangguan; penghuni otomatis memakai Metode A.</p></div></label>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"><div class="field"><label for="me">Lingkungan</label><select class="input" id="me"><option value="sandbox" ${st.midtrans_env === 'sandbox' ? 'selected' : ''}>Sandbox (uji)</option><option value="produksi" ${st.midtrans_env === 'produksi' ? 'selected' : ''}>Produksi</option></select></div>${f('mp', 'Biaya Midtrans (%)', st.biaya_persen, 'number', 'step="0.01" min="0"')}${f('mt', 'Biaya tetap (Rp)', st.biaya_tetap, 'number', 'min="0"')}</div>
        <p class="muted sm">Biaya ditanggung kas mess dan dicatat otomatis sebagai pengeluaran saat pembayaran lunas.</p></section>
      <section class="card flat col g16"><h2 class="t16">Umum</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${f('jh', 'Jatuh tempo bawaan (hari)', st.jatuh_tempo_hari, 'number', 'min="1"')}${f('sa', 'Saldo kas awal (Rp)', st.saldo_awal, 'number', 'min="0"')}${f('ua', 'URL aplikasi (untuk email)', st.url_aplikasi, 'url')}</div></section>
      <button class="btn primary" style="align-self:flex-start" data-act="simpanPengaturan">Simpan Pengaturan</button></div>`;
  };
  ACT.ubahSandi = (b) => K2.sibuk(b, async () => {
    const j = await K2.api('ubahSandi', { lama: $('#sl').value, baru: $('#sb').value }, { tulis: true });
    S.token = j.data.token; K2.lsSet('k2_token', S.token); $('#sl').value = ''; $('#sb').value = ''; K2.toast('Kata sandi diperbarui.');
  });
  ACT.simpanPengaturan = (b) => K2.sibuk(b, async () => {
    const d = { nama_bank: $('#pb').value, no_rekening: $('#pr').value, atas_nama: $('#pa').value, midtrans_aktif: $('#mo').checked ? 'Y' : 'N', midtrans_env: $('#me').value, biaya_persen: $('#mp').value, biaya_tetap: $('#mt').value, jatuh_tempo_hari: $('#jh').value, saldo_awal: $('#sa').value, url_aplikasi: $('#ua').value };
    const q = $('#pq').files[0];
    if (q) { const p = await K2.bacaBerkas(q); d.qris_base64 = p.base64; d.qris_mime = p.mime; d.qris_nama = p.nama; }
    await K2.api('simpanPengaturan', d, { tulis: true });
    K2.toast('Pengaturan disimpan.'); await K2.segarkan();
  });
  ACT.editUser = (b) => {
    const u = b.dataset.id ? D().users.find((x) => x.id === b.dataset.id) : { nama: '', username: '', peran: 'Pengelola', email: '', no_wa: '', warna: '#14EBA3', aktif: 'Y' };
    const baru = !b.dataset.id, diri = u.id === S.user.id;
    const m = K2.modal(`<div class="between"><h2 class="t16">${baru ? 'Tambah Penghuni' : 'Ubah ' + esc(u.nama)}</h2><button class="btn ghost sm" data-act="tutup" aria-label="Tutup">${ikon('x')}</button></div>
      <div class="field"><label for="un">Nama</label><input class="input" id="un" value="${esc(u.nama)}"></div><div class="field"><label for="uu">Username</label><input class="input" id="uu" value="${esc(u.username)}" autocapitalize="none"></div>
      <div class="field"><label for="up">Peran</label><select class="input" id="up" ${diri ? 'disabled' : ''}><option ${u.peran === 'Pengelola' ? 'selected' : ''}>Pengelola</option><option ${u.peran === 'Admin' ? 'selected' : ''}>Admin</option></select></div>
      <div class="field"><label for="ue">Email (untuk notifikasi)</label><input class="input" id="ue" type="email" value="${esc(u.email)}"></div><div class="field"><label for="uw">No. WhatsApp</label><input class="input" id="uw" value="${esc(u.no_wa)}"></div>
      <div class="field"><label for="us">${baru ? 'Kata sandi awal (min. 6)' : 'Reset kata sandi (kosongkan bila tidak diubah)'}</label><input class="input" id="us" type="password" autocomplete="new-password"></div>
      ${baru || diri ? '' : `<label class="check"><input type="checkbox" id="ua2" ${u.aktif === 'Y' ? 'checked' : ''}><span>Akun aktif</span></label>`}
      <button class="btn primary" id="usimpan">Simpan</button>`);
    m.querySelector('#usimpan').onclick = (e) => K2.sibuk(e.currentTarget, async () => {
      await K2.api('simpanPengguna', { id: u.id, nama: m.querySelector('#un').value, username: m.querySelector('#uu').value, peran: diri ? 'Admin' : m.querySelector('#up').value, email: m.querySelector('#ue').value, no_wa: m.querySelector('#uw').value, sandi: m.querySelector('#us').value, warna: u.warna, aktif: m.querySelector('#ua2') && !m.querySelector('#ua2').checked ? 'N' : 'Y' }, { tulis: true });
      K2.tutupModal(); K2.toast('Pengguna disimpan.'); await K2.segarkan();
    });
  };

  /* ======================= CEK STRUK (PUBLIK) ======================= */
  V.cek = async function (r) {
    const root = document.getElementById('app');
    root.innerHTML = `<main class="login"><div class="card col g16" id="hasil"><div class="sk" style="height:120px"></div></div></main>`;
    let isi;
    try {
      const url = window.K2_CONFIG.GAS_URL + '?action=verifStruk&no=' + encodeURIComponent(r.q.no || '') + '&sig=' + encodeURIComponent(r.q.sig || '');
      const j = await (await fetch(url)).json(); const d = j.data || {};
      isi = d.valid ? `<div class="alert ok">${ikon('shield-check')}<div><p class="t">Struk asli dan sah</p><p class="sm">Tanda tangan digital cocok.</p></div></div><div class="receipt"><div class="line"><span>Nomor Struk</span><b>${esc(d.no_struk)}</b></div><div class="line"><span>Penghuni</span><b>${esc(d.nama)}</b></div>${d.item.map((i) => `<div class="line"><span>${esc(i.jenis)} • ${K2.periode(i.periode)}</span><b>${rp(i.jumlah)}</b></div>`).join('')}<div class="line"><span>Tanggal</span><b>${K2.tglJam(d.waktu)}</b></div><div class="line"><span>Metode</span><b>${K2.metode(d.metode)}</b></div><p class="tot">${rp(d.total)}</p></div>`
        : `<div class="alert bad">${ikon('shield-x')}<div><p class="t">Struk tidak valid</p><p class="sm">${esc(d.alasan || j.message || 'Tidak dapat diverifikasi.')}</p></div></div>`;
    } catch (e) { isi = `<div class="alert bad">${ikon('wifi-off')}<span>Tidak bisa memeriksa struk. Periksa koneksi internet.</span></div>`; }
    document.getElementById('hasil').innerHTML = `<div class="row g16"><div class="ibox b lg">${ikon('zap')}</div><div><h1 class="t18">Verifikasi Struk</h1><p class="muted sm">Mess Billing System K2</p></div></div>${isi}<a class="btn" href="#/beranda">Buka aplikasi</a>`;
    K2.icons();
  };
})();
