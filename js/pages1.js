/* pages1.js — Dashboard, Input Transaksi, Daftar Transaksi */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, R = Router;
  var C = { infaq: '#2563eb', pem: '#0f766e', out: '#dc2626' };
  function bisaInput() { return S.me && S.me.role !== 'masjid'; }
  function kosong(teks) { return '<div class="empty">' + ic('kosong') + '<p>' + esc(teks) + '</p></div>'; }

  /* ================= DASHBOARD ================= */
  function barisDash(t) {
    return '<div class="lr g-dash"><div class="cl">' + U.tgl(t.tanggal) + '</div><div class="cl">' + U.badge(t.jenis) + '</div><div class="cl hide-m"><div class="t">' + esc(t.kategori) + '</div></div>' +
      '<div class="cl"><div class="t">' + esc(t.keterangan || t.pihak || '—') + '</div><div class="small mut" style="display:none">' + esc(t.kategori) + '</div></div><div class="cl r">' + U.nom(t) + '</div></div>';
  }
  R.daftar('dashboard', {
    kerangka: 'dash',
    muat: function () { return [['trx.all', {}]]; },
    render: function (ctx, d) {
      var trx = d[0], hari = U.hariIni(), bln = hari.slice(0, 7), semua = U.agg(trx), saldo = semua.net;
      var bulanIni = U.agg(U.antara(trx, bln + '-01', bln + '-31')), awal = U.saldoSebelum(trx, bln + '-01');
      var pct = awal > 0 ? bulanIni.net / awal * 100 : null, hariIni = U.agg(trx.filter(function (t) { return t.tanggal === hari; }));
      var e = Data.ada('trx.all', {}), upd = e ? U.jam(e.t) : U.jam();
      var lab = [], masuk = [], keluar = [], i;
      for (i = 5; i >= 0; i--) { var ym = U.geserBulan(bln, -i), a = U.agg(U.antara(trx, ym + '-01', ym + '-31')); lab.push(U.bulanS(ym)); masuk.push(a.masuk); keluar.push(a.keluar); }
      var tot = bulanIni.masuk + bulanIni.keluar, parts = [{ n: 'Infaq', v: bulanIni.infaq, c: C.infaq }, { n: 'Pemasukan', v: bulanIni.pemasukan, c: C.pem }, { n: 'Pengeluaran', v: bulanIni.keluar, c: C.out }];
      var terbaru = U.urut(trx).slice(0, 5);
      var chip = pct === null ? '' : '<span class="trendchip">' + ic('tren', 'sm') + (pct >= 0 ? '+' : '') + pct.toFixed(1).replace('.', ',') + '% bulan ini</span>';
      return '<section class="hero mb"><div><div class="lbl">Saldo Kas ' + chip + '</div><div class="big tab-num">' + U.rp(saldo) + '</div><small>Terakhir diperbarui hari ini, pukul ' + upd + ' WIB</small></div>' +
        (bisaInput() ? '<a class="btn" href="#/input">' + ic('tambah') + 'Tambah Transaksi</a>' : '') + '</section>' +
        '<div class="cg c3 mb"><div class="card"><div class="stat"><div><div class="k">Masuk Hari Ini</div><div class="v tab-num">' + U.rp(hariIni.masuk) + '</div></div><span class="bub in">' + ic('atas') + '</span></div></div>' +
        '<div class="card"><div class="stat"><div><div class="k">Keluar Hari Ini</div><div class="v tab-num">' + U.rp(hariIni.keluar) + '</div></div><span class="bub out">' + ic('bawah') + '</span></div></div>' +
        '<div class="card"><div class="stat"><div><div class="k">Infaq Bulan Ini</div><div class="v tab-num">' + U.rp(bulanIni.infaq) + '</div></div><span class="bub inf">' + ic('hati') + '</span></div></div></div>' +
        '<div class="cg c21 mb"><div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3>Masuk vs Keluar per Bulan</h3><div class="sub">Perbandingan arus kas 6 bulan terakhir</div></div><div class="legend"><span><i style="background:' + C.pem + '"></i>Pemasukan</span><span><i style="background:' + C.out + '"></i>Pengeluaran</span></div></div>' +
        U.garis(lab, [{ n: 'Pemasukan', v: masuk, c: C.pem }, { n: 'Pengeluaran', v: keluar, c: C.out }], { id: 'd', label: 'Masuk dan keluar per bulan' }) + '</div>' +
        '<div class="card"><h3>Komposisi Kategori</h3><div class="sub">Distribusi transaksi bulan ini</div><div class="donutw" style="margin-top:12px">' + U.donat(parts, tot ? '100%' : '0%') + '<div class="dl" style="width:100%">' +
        parts.map(function (p) { return '<div class="it"><span><i style="background:' + p.c + '"></i>' + p.n + '</span><b>' + (tot ? Math.round(p.v / tot * 100) : 0) + '%</b></div>'; }).join('') + '</div></div></div></div>' +
        '<div class="card flush lst"><div style="display:flex;justify-content:space-between;align-items:center;padding:20px 22px"><div><h3>5 Transaksi Terbaru</h3><div class="sub">Catatan kas masuk dan keluar terkini</div></div><a href="#/transaksi" style="font-weight:600;text-decoration:none">Lihat Semua ' + ic('kanan-kecil', 'sm') + '</a></div>' +
        '<div class="lh g-dash"><div>Tanggal</div><div>Jenis</div><div>Kategori</div><div>Keterangan</div><div class="r">Nominal</div></div>' +
        (terbaru.length ? terbaru.map(barisDash).join('') : kosong('Belum ada transaksi. Mulai catat dari tombol Tambah Transaksi.')) + '</div>';
    }
  });

  /* ================= INPUT TRANSAKSI ================= */
  R.daftar('input', {
    statis: true,
    muat: function (q) { return q.id ? [['trx.all', {}]] : []; },
    render: function (ctx, d) {
      var ed = null;
      if (ctx.q.id) {
        if (S.me.role !== 'pengurus') return '<div class="card empty">' + ic('perisai') + '<p>Hanya Pengurus yang dapat mengubah transaksi.</p><a class="btn" href="#/transaksi">Kembali</a></div>';
        ed = d[0].filter(function (t) { return t.id === ctx.q.id; })[0];
        if (!ed) return '<div class="card empty">' + ic('kosong') + '<p>Transaksi tidak ditemukan.</p><a class="btn" href="#/transaksi">Kembali</a></div>';
      }
      var st = ctx.st; st.f = { jenis: ed ? ed.jenis : (st.f && !st.f.edit ? st.f.jenis : 'Infaq'), edit: ed ? ed.id : null, nominal: ed ? ed.nominal : '', tanggal: ed ? ed.tanggal : U.hariIni(), kategori: ed ? ed.kategori : '', pihak: ed ? ed.pihak : '', ket: ed ? ed.keterangan : '', foto: null, hapusBukti: false, adaBukti: ed ? ed.bukti : 0 };
      return '<div class="card form"><div style="display:flex;gap:14px;align-items:center;margin-bottom:22px"><a class="btn sm" href="#/transaksi">' + ic('kiri', 'sm') + 'Kembali</a><h1 style="font-size:26px">' + (ed ? 'Ubah Transaksi' : 'Input Transaksi') + '</h1></div>' +
        '<form id="ft" novalidate><div class="fld"><label class="lb">Jenis Transaksi</label><div class="seg" id="sj"></div></div>' +
        '<div class="fld"><label class="lb" for="nm">Nominal (Rupiah)</label><div class="ig"><input class="inp nominal" id="nm" inputmode="numeric" autocomplete="off" placeholder="Rp 0" style="padding-left:16px"></div><p class="emsg" id="e_nm" hidden></p></div>' +
        '<div class="grid2"><div class="fld"><label class="lb" for="tg">Tanggal</label><input class="inp" id="tg" type="date" max="2100-12-31" min="2000-01-01"><p class="emsg" id="e_tg" hidden></p></div><div class="fld"><label class="lb" for="kt">Kategori</label><select class="sel" id="kt"></select><p class="emsg" id="e_kt" hidden></p></div></div>' +
        '<div class="fld"><label class="lb" for="ph" id="lph">Penerima / Pemberi</label><input class="inp" id="ph" maxlength="80" placeholder="Contoh: Jamaah Masjid / H. Ahmad"></div>' +
        '<div class="fld"><label class="lb" for="kb">Keterangan</label><textarea class="ta" id="kb" maxlength="200" placeholder="Tambahkan catatan detail transaksi…"></textarea></div>' +
        '<div class="fld"><label class="lb">Unggah foto bukti/nota</label><div class="drop" id="drop" tabindex="0" role="button"><span class="bub">' + ic('kamera', 'lg') + '</span><div style="font-weight:600;color:var(--ink)">Klik untuk unggah atau seret foto ke sini</div><div class="small">Format JPG/PNG — otomatis dikecilkan agar hemat kuota</div></div><input type="file" id="fl" accept="image/*" hidden><div id="pv"></div></div>' +
        '<div class="stick noprint"><a class="btn ghost" href="#/transaksi">Batal</a><div class="fin">' + (ed ? '' : '<button class="btn" type="button" id="lagi">Simpan &amp; Tambah Lagi</button>') + '<button class="btn pri" type="submit" id="sv">' + ic('centang') + 'Simpan</button></div></div></form></div>';
    },
    pasang: function (ctx) {
      var f = ctx.st.f, div = ctx.div, el = function (id) { return div.querySelector('#' + id); };
      function segJenis() {
        el('sj').innerHTML = ['Infaq', 'Pemasukan', 'Pengeluaran'].map(function (j) { return '<button type="button" data-j="' + j + '" class="' + (f.jenis === j ? 'on ' + j.toLowerCase() : '') + '">' + ic(j === 'Infaq' ? 'hati' : j === 'Pemasukan' ? 'masuk-panah' : 'keluar-panah', 'sm') + j + '</button>'; }).join('');
        var tipe = f.jenis === 'Pengeluaran' ? 'Keluar' : 'Masuk', opts = S.kategori.filter(function (k) { return k.jenis === tipe && (k.aktif || k.nama === f.kategori); });
        if (!opts.some(function (k) { return k.nama === f.kategori; })) f.kategori = opts.length ? opts[0].nama : '';
        el('kt').innerHTML = opts.length ? opts.map(function (k) { return '<option' + (k.nama === f.kategori ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') : '<option value="">(belum ada kategori)</option>';
        el('lph').textContent = f.jenis === 'Pengeluaran' ? 'Penerima' : 'Pemberi';
      }
      function pv() {
        var h = '';
        if (f.foto) h = '<div class="prev"><img alt="Pratinjau bukti" src="' + f.foto + '"><div style="flex:1"><b>Foto siap diunggah</b><div class="small mut">' + Math.round(f.foto.length * .75 / 1024) + ' KB setelah dikompres</div></div><button type="button" class="iconbtn" data-hapus-foto aria-label="Hapus foto">' + ic('sampah') + '</button></div>';
        else if (f.adaBukti && !f.hapusBukti) h = '<div class="prev">' + ic('gambar', 'lg') + '<div style="flex:1"><b>Bukti tersimpan</b></div><button type="button" class="btn sm" data-lihat>Lihat</button><button type="button" class="iconbtn" data-hapus-lama aria-label="Hapus bukti">' + ic('sampah') + '</button></div>';
        el('pv').innerHTML = h;
      }
      segJenis(); pv();
      el('nm').value = f.nominal ? U.angka(f.nominal) : ''; el('tg').value = f.tanggal; el('ph').value = f.pihak; el('kb').value = f.ket;
      el('sj').onclick = function (e) { var b = e.target.closest('[data-j]'); if (b) { f.jenis = b.getAttribute('data-j'); f.kategori = ''; segJenis(); } };
      el('kt').onchange = function () { f.kategori = this.value; };
      el('nm').oninput = function () { var v = this.value.replace(/\D/g, '').slice(0, 12); f.nominal = v ? +v : ''; this.value = v ? U.angka(v) : ''; };
      var fl = el('fl'), drop = el('drop');
      drop.onclick = function () { fl.click(); }; drop.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fl.click(); } };
      ['dragover', 'dragenter'].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function () { drop.classList.remove('over'); }); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) ambilFoto(e.dataTransfer.files[0]); });
      fl.onchange = function () { if (fl.files[0]) ambilFoto(fl.files[0]); fl.value = ''; };
      function ambilFoto(file) { U.kompres(file, 1280, .8).then(function (u) { f.foto = u; pv(); }, function (er) { U.toast(er.message, 'err'); }); }
      el('pv').onclick = function (e) {
        if (e.target.closest('[data-hapus-foto]')) { f.foto = null; pv(); }
        else if (e.target.closest('[data-hapus-lama]')) { f.hapusBukti = true; pv(); }
        else if (e.target.closest('[data-lihat]')) lihatBukti(f.edit);
      };
      function salah(id, msg) { var e = el('e_' + id); e.hidden = !msg; e.textContent = msg || ''; el(id).classList.toggle('err', !!msg); }
      function simpan(lagi) {
        f.pihak = el('ph').value.trim(); f.ket = el('kb').value.trim(); f.tanggal = el('tg').value;
        var ok = true; salah('nm', ''); salah('tg', ''); salah('kt', '');
        if (!f.nominal || f.nominal < 1) { salah('nm', 'Nominal wajib diisi (lebih dari 0).'); ok = false; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f.tanggal)) { salah('tg', 'Tanggal wajib diisi.'); ok = false; }
        if (!f.kategori) { salah('kt', 'Pilih kategori. Pengurus dapat menambah kategori di menu Kategori.'); ok = false; }
        if (!ok) return;
        var b1 = el('sv'), b2 = el('lagi'); U.sibuk(b1, true); if (b2) b2.disabled = true;
        var langkah = f.foto ? T('bukti.upload', { data: f.foto }).then(function (r) { return r.fileId; }) : Promise.resolve(null);
        langkah.then(function (fid) {
          var p = { tanggal: f.tanggal, jenis: f.jenis, kategori: f.kategori, nominal: f.nominal, keterangan: f.ket, pihak: f.pihak };
          if (fid) p.bukti = fid; else if (f.hapusBukti) p.bukti = '';
          if (f.edit) p.id = f.edit;
          return T(f.edit ? 'trx.update' : 'trx.add', p, { sesudah: [['trx.all', {}]] });
        }).then(function () {
          U.toast(f.edit ? 'Transaksi diperbarui' : 'Transaksi tersimpan', 'ok');
          if (lagi) { var j = f.jenis, t = f.tanggal; ctx.st.f = null; ctx.st.f = { jenis: j }; R.tampil(true); }
          else { ctx.st.f = null; R.nav('#/transaksi'); }
        }, function (er) { U.sibuk(b1, false); if (b2) b2.disabled = false; U.toast(er.message, 'err'); });
      }
      el('ft').onsubmit = function (e) { e.preventDefault(); simpan(false); };
      if (el('lagi')) el('lagi').onclick = function () { simpan(true); };
    }
  });

  /* ---------- lihat bukti (dipakai Input & Daftar) ---------- */
  function lihatBukti(id) {
    var mo = U.modal({ judul: 'Bukti Transaksi', isi: '<div id="bx" style="min-height:120px;display:grid;place-items:center"><div class="skel" style="width:100%;height:240px"></div></div>', lebar: 720, tanpaFokus: true });
    Q('bukti.get', { id: id }, { ttl: 600000 }).then(function (r) { var b = mo.querySelector('#bx'); if (b) b.innerHTML = '<img alt="Bukti transaksi" style="max-width:100%;max-height:70vh;border-radius:12px" src="' + r.dataUrl + '">'; },
      function (er) { var b = mo.querySelector('#bx'); if (b) b.innerHTML = '<p class="emsg">' + esc(er.message) + '</p>'; });
  }
  window.lihatBukti = lihatBukti;

  /* ================= DAFTAR TRANSAKSI ================= */
  var PER = 20;
  function saring(trx, st) {
    var q = (st.q || '').toLowerCase().trim();
    return U.urut(trx).filter(function (t) {
      if (st.jenis && t.jenis !== st.jenis) return false;
      if (st.kat && t.kategori !== st.kat) return false;
      if (st.dari && t.tanggal < st.dari) return false;
      if (st.sampai && t.tanggal > st.sampai) return false;
      if (q && (t.kategori + ' ' + t.keterangan + ' ' + t.pihak + ' ' + t.jenis + ' ' + t.id + ' ' + t.oleh + ' ' + t.nominal).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function barisTrx(t, admin) {
    return '<div class="lr g-trx klik" data-id="' + esc(t.id) + '"><div class="cl">' + U.tgl(t.tanggal) + '</div><div class="cl">' + U.badge(t.jenis) + '</div><div class="cl hide-m"><div class="t">' + esc(t.kategori) + '</div></div>' +
      '<div class="cl"><div class="t">' + esc(t.keterangan || '—') + '</div>' + (t.pihak ? '<div class="small mut t">' + esc(t.pihak) + '</div>' : '') + '<div class="small mut" style="display:none">' + esc(t.kategori) + '</div></div>' +
      '<div class="cl r">' + U.nom(t) + '</div><div class="cl r hide-m">' + (t.bukti ? '<span title="Ada bukti" class="mut">' + ic('gambar', 'sm') + '</span>' : '') + (admin ? ' <button class="iconbtn" data-edit="' + esc(t.id) + '" aria-label="Ubah">' + ic('pensil', 'sm') + '</button><button class="iconbtn" data-del="' + esc(t.id) + '" aria-label="Hapus">' + ic('sampah', 'sm') + '</button>' : '') + '</div></div>';
  }
  function daftarHtml(ctx, trx) {
    var st = ctx.st, list = saring(trx, st), a = U.agg(list), hal = Math.max(1, Math.min(st.hal || 1, Math.ceil(list.length / PER))), admin = S.me.role === 'pengurus';
    st.hal = hal; var potong = list.slice((hal - 1) * PER, hal * PER);
    return '<div class="lst"><div class="lh g-trx"><div>Tanggal</div><div>Jenis</div><div>Kategori</div><div>Keterangan</div><div class="r">Nominal</div><div class="r"></div></div>' +
      (potong.length ? potong.map(function (t) { return barisTrx(t, admin); }).join('') : kosong(trx.length ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi.')) + '</div>' +
      '<div class="pager"><span class="mut">' + list.length + ' transaksi · Masuk <b class="plus">' + U.rp(a.masuk) + '</b> · Keluar <b class="minus">' + U.rp(a.keluar) + '</b></span><span class="fin"><button class="btn sm" data-p="-1" ' + (hal <= 1 ? 'disabled' : '') + '>' + ic('kiri', 'sm') + '</button><span>Hal ' + hal + ' / ' + Math.max(1, Math.ceil(list.length / PER)) + '</span><button class="btn sm" data-p="1" ' + (hal >= Math.ceil(list.length / PER) ? 'disabled' : '') + '>' + ic('kanan', 'sm') + '</button></span></div>';
  }
  function detail(t) {
    var admin = S.me.role === 'pengurus';
    var mo = U.modal({ judul: 'Detail Transaksi', tanpaFokus: true, isi: '<dl class="kv"><dt>ID</dt><dd>' + esc(t.id) + '</dd><dt>Tanggal</dt><dd>' + U.tglPanjang(t.tanggal) + '</dd><dt>Jenis</dt><dd>' + U.badge(t.jenis) + '</dd><dt>Kategori</dt><dd>' + esc(t.kategori) + '</dd><dt>Nominal</dt><dd>' + U.nom(t) + '</dd>' + (t.pihak ? '<dt>' + (t.jenis === 'Pengeluaran' ? 'Penerima' : 'Pemberi') + '</dt><dd>' + esc(t.pihak) + '</dd>' : '') + '<dt>Keterangan</dt><dd>' + esc(t.keterangan || '—') + '</dd><dt>Dicatat oleh</dt><dd>' + esc(t.oleh) + ' · ' + esc(t.pada) + '</dd>' + (t.ubah ? '<dt>Terakhir diubah</dt><dd>' + esc(t.ubah) + '</dd>' : '') + '</dl>' + (t.bukti ? '<div style="margin-top:16px"><button class="btn" data-b>' + ic('gambar', 'sm') + 'Lihat bukti</button></div>' : ''),
      tombol: admin ? '<button class="btn danger" data-d>' + ic('sampah', 'sm') + 'Hapus</button><a class="btn pri" href="#/input?id=' + encodeURIComponent(t.id) + '" data-e>' + ic('pensil', 'sm') + 'Ubah</a>' : null });
    var b = mo.querySelector('[data-b]'); if (b) b.onclick = function () { lihatBukti(t.id); };
    var e = mo.querySelector('[data-e]'); if (e) e.onclick = function () { mo.tutup(); };
    var d = mo.querySelector('[data-d]'); if (d) d.onclick = function () { mo.tutup(); hapus(t); };
  }
  function hapus(t) {
    U.konfirmasi('Hapus transaksi?', 'Transaksi <b>' + esc(t.kategori) + ' ' + U.rp(t.nominal) + '</b> tanggal ' + U.tgl(t.tanggal) + ' akan dihapus permanen. Riwayatnya tetap tercatat di Log.', 'Hapus', true).then(function (y) {
      if (!y) return;
      T('trx.delete', { id: t.id }, { sesudah: [['trx.all', {}]] }).then(function () { U.toast('Transaksi dihapus', 'ok'); R.muatUlang(); }, function (er) { U.toast(er.message, 'err'); });
    });
  }
  R.daftar('transaksi', {
    kerangka: 'tabel', cari: 'Cari transaksi, kategori, atau keterangan…',
    muat: function () { return [['trx.all', {}]]; },
    ubahCari: function (ctx) { var f = ctx.div && ctx.div.querySelector('#fq'); if (f) f.value = ctx.st.q || ''; ctx.st.hal = 1; isi(ctx); },
    render: function (ctx, d) {
      var st = ctx.st, kats = {}; d[0].forEach(function (t) { kats[t.kategori] = 1; });
      if (ctx.q.q != null) st.q = ctx.q.q;
      return '<div class="ph"><div><h1>Daftar Transaksi</h1><p>Semua catatan kas masuk dan keluar</p></div>' + (bisaInput() ? '<a class="btn pri" href="#/input">' + ic('tambah') + 'Tambah Transaksi</a>' : '') + '</div>' +
        '<div class="card flush"><div class="toolbar"><div class="chips" id="cj">' + ['', 'Infaq', 'Pemasukan', 'Pengeluaran'].map(function (j) { return '<button class="chip ' + ((st.jenis || '') === j ? 'on' : '') + '" data-j="' + j + '">' + (j || 'Semua') + '</button>'; }).join('') + '</div>' +
        '<input class="inp" id="fq" type="search" placeholder="Cari…" style="flex:1 1 180px" value="' + esc(st.q || '') + '"><select class="sel" id="fk"><option value="">Semua kategori</option>' + Object.keys(kats).sort().map(function (k) { return '<option' + (st.kat === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>' +
        '<input class="inp" type="date" id="fd" value="' + (st.dari || '') + '" aria-label="Dari tanggal"><input class="inp" type="date" id="fs" value="' + (st.sampai || '') + '" aria-label="Sampai tanggal"><button class="btn sm" id="csv">' + ic('unduh', 'sm') + 'CSV</button></div><div id="daftar">' + daftarHtml(ctx, d[0]) + '</div></div>';
    },
    pasang: function (ctx, d) { pasangDaftar(ctx, d[0]); }
  });
  function isi(ctx) { var e = Data.ada('trx.all', {}); if (!e || !ctx.div) return; var h = ctx.div.querySelector('#daftar'); if (h) h.innerHTML = daftarHtml(ctx, e.d); }
  function pasangDaftar(ctx, trx) {
    var st = ctx.st, div = ctx.div, $d = function (s) { return div.querySelector(s); };
    $d('#cj').onclick = function (e) { var b = e.target.closest('[data-j]'); if (!b) return; st.jenis = b.getAttribute('data-j'); st.hal = 1; U.$$('#cj .chip', div).forEach(function (c) { c.classList.toggle('on', c === b); }); isi(ctx); };
    $d('#fq').oninput = debounce(function () { st.q = this.value; st.hal = 1; var c = $('#cari'); if (c) c.value = st.q; isi(ctx); }, 150);
    $d('#fk').onchange = function () { st.kat = this.value; st.hal = 1; isi(ctx); };
    $d('#fd').onchange = function () { st.dari = this.value; st.hal = 1; isi(ctx); };
    $d('#fs').onchange = function () { st.sampai = this.value; st.hal = 1; isi(ctx); };
    $d('#csv').onclick = function () {
      var rows = [['ID', 'Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Penerima/Pemberi', 'Nominal', 'Dicatat oleh']].concat(saring(trx, st).map(function (t) { return [t.id, t.tanggal, t.jenis, t.kategori, t.keterangan, t.pihak, (U.masuk(t) ? '' : '-') + t.nominal, t.oleh]; }));
      U.unduh('Transaksi-' + U.hariIni() + '.csv', U.csv(rows), 'text/csv;charset=utf-8');
    };
    $d('#daftar').onclick = function (e) {
      var p = e.target.closest('[data-p]'); if (p) { st.hal = (st.hal || 1) + (+p.getAttribute('data-p')); isi(ctx); window.scrollTo(0, 0); return; }
      var cur = Data.ada('trx.all', {}); var all = cur ? cur.d : trx;
      var ed = e.target.closest('[data-edit]'); if (ed) { R.nav('#/input?id=' + encodeURIComponent(ed.getAttribute('data-edit'))); return; }
      var de = e.target.closest('[data-del]'); if (de) { var t = all.filter(function (x) { return x.id === de.getAttribute('data-del'); })[0]; if (t) hapus(t); return; }
      var r = e.target.closest('.lr[data-id]'); if (r) { var t2 = all.filter(function (x) { return x.id === r.getAttribute('data-id'); })[0]; if (t2) detail(t2); }
    };
  }
})();
