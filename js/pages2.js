/* pages2.js — Laporan Harian/Bulanan (PDF, Excel, email) dan Statistik */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, R = Router;
  var C = { infaq: '#2563eb', pem: '#0f766e', out: '#dc2626' };
  function kosong(t) { return '<div class="empty">' + ic('kosong') + '<p>' + esc(t) + '</p></div>'; }

  /* ================= LAPORAN ================= */
  function hitung(trx, mode, tgl) {
    var a = mode === 'harian' ? tgl : tgl + '-01', b = mode === 'harian' ? tgl : tgl + '-31';
    var list = U.antara(trx, a, b).sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : x.tanggal > y.tanggal ? 1 : (x.id < y.id ? -1 : 1); });
    var awal = U.saldoSebelum(trx, a), ag = U.agg(list), rek = {}, akhir = awal + ag.net;
    list.forEach(function (t) { var k = t.kategori + '|' + t.jenis; rek[k] = rek[k] || { kategori: t.kategori, jenis: t.jenis, n: 0, v: 0 }; rek[k].n++; rek[k].v += t.nominal; });
    var rekap = Object.keys(rek).map(function (k) { return rek[k]; }).sort(function (p, q) { return (p.jenis === 'Pengeluaran') - (q.jenis === 'Pengeluaran') || q.v - p.v; });
    var topIn = rekap.filter(function (r) { return r.jenis !== 'Pengeluaran'; }).slice(0, 3).map(function (r) { return r.kategori; }).join(', '), topOut = rekap.filter(function (r) { return r.jenis === 'Pengeluaran'; }).slice(0, 3).map(function (r) { return r.kategori; }).join(', ');
    return { list: list, awal: awal, ag: ag, rekap: rekap, akhir: akhir, topIn: topIn, topOut: topOut };
  }
  function namaLap(mode, tgl) { return 'Laporan-' + (mode === 'harian' ? 'Harian' : 'Bulanan') + '-' + tgl; }

  function kertas(mode, tgl, h) {
    var p = S.profil || {}, nama = p.nama_kelompok || S.namaApp, bulan = mode === 'bulanan';
    return '<div class="kertas-wrap"><article class="kertas" id="kertas"><div class="kh"><div style="display:flex;gap:14px;align-items:center"><div class="lg">' + ic('masjid', 'lg') + '</div><div><h2>' + esc(nama) + '</h2><div style="color:#3e4947">' + esc(p.alamat || 'Buku Kas Masjid & Komunitas') + '</div></div></div>' +
      '<div style="text-align:right"><span class="badge" style="background:#b9f7ec;color:#005c55">Laporan ' + (bulan ? 'Bulanan' : 'Harian') + '</span><div style="font-weight:700;margin-top:6px">' + (bulan ? U.bulanNama(tgl) : U.tglPanjang(tgl)) + '</div><div class="small" style="color:#3e4947">Dicetak: ' + U.tgl(U.hariIni()) + ', ' + U.jam() + ' WIB</div></div></div>' +
      '<div class="small" style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:6px"><span>Saldo awal: <b>' + U.rp(h.awal) + '</b></span><span>Total masuk: <b>' + U.rp(h.ag.masuk) + '</b></span><span>Total keluar: <b>' + U.rp(h.ag.keluar) + '</b></span><span>Saldo akhir: <b>' + U.rp(h.akhir) + '</b></span></div>' +
      '<h4>Rekapitulasi Arus Kas per Kategori</h4><div class="lst" style="border:1px solid #dbe4f3;border-radius:12px;overflow:hidden"><div class="lh g-rek"><div>Kategori</div><div>Jenis</div><div class="r">Transaksi</div><div class="r">Jumlah (Rp)</div></div>' +
      (h.rekap.length ? h.rekap.map(function (r) { var m = r.jenis !== 'Pengeluaran'; return '<div class="lr g-rek"><div class="cl"><div class="t">' + esc(r.kategori) + '</div></div><div class="cl">' + U.badge(r.jenis) + '</div><div class="cl r">' + r.n + '</div><div class="cl r tab-num ' + (m ? 'plus' : 'minus') + '">' + (m ? '+ ' : '- ') + U.rp(r.v) + '</div></div>'; }).join('') + '<div class="lr g-rek tot"><div class="cl">Total Mutasi Bersih Periode Ini</div><div></div><div class="cl r">' + h.ag.n + '</div><div class="cl r tab-num ' + (h.ag.net >= 0 ? 'plus' : 'minus') + '">' + (h.ag.net >= 0 ? '+ ' : '- ') + U.rp(Math.abs(h.ag.net)) + '</div></div>' : kosong('Tidak ada transaksi pada periode ini.')) + '</div>' +
      (h.list.length ? '<h4>Rincian Transaksi</h4><div class="lst" style="border:1px solid #dbe4f3;border-radius:12px;overflow:hidden"><div class="lh g-rin"><div>Tanggal</div><div>Uraian</div><div>Kategori</div><div class="r">Masuk</div><div class="r">Keluar</div></div>' +
        h.list.map(function (t) { var m = U.masuk(t); return '<div class="lr g-rin"><div class="cl">' + U.tgl(t.tanggal) + '</div><div class="cl"><div class="t">' + esc(t.keterangan || t.pihak || '—') + '</div></div><div class="cl hide-m"><div class="t">' + esc(t.kategori) + '</div></div><div class="cl r tab-num plus">' + (m ? U.rp(t.nominal) : '') + '</div><div class="cl r tab-num minus">' + (m ? '' : U.rp(t.nominal)) + '</div></div>'; }).join('') + '</div>' : '') +
      '<div class="ttd"><div>Mengetahui,<br><b>' + esc(p.jabatan_ku || 'Tanda Tangan KU Kelompok') + '</b><div class="gap"></div><span class="nm">' + esc(p.nama_ku || '(............................)') + '</span></div><div>' + esc((p.alamat ? p.alamat.split(',')[0] + ', ' : '') + U.tgl(U.hariIni())) + '<br><b>' + esc(p.jabatan_pengurus || 'Tanda Tangan Pengurus') + '</b><div class="gap"></div><span class="nm">' + esc(p.nama_pengurus || '(............................)') + '</span></div></div></article></div>';
  }

  function excel(mode, tgl, h) {
    var td = function (v, s) { return '<td' + (s ? ' style="' + s + '"' : '') + '>' + U.selXls(v) + '</td>'; }, p = S.profil || {};
    var rows = '<tr><td colspan="6"><b>' + esc(p.nama_kelompok || S.namaApp) + '</b></td></tr><tr><td colspan="6">Laporan ' + (mode === 'harian' ? 'Harian ' : 'Bulanan ') + esc(tgl) + '</td></tr><tr></tr>' +
      '<tr><td>Saldo awal</td><td>' + h.awal + '</td></tr><tr><td>Total masuk</td><td>' + h.ag.masuk + '</td></tr><tr><td>Total keluar</td><td>' + h.ag.keluar + '</td></tr><tr><td><b>Saldo akhir</b></td><td><b>' + h.akhir + '</b></td></tr><tr></tr>' +
      '<tr style="background:#eee"><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Penerima/Pemberi</th><th>Keterangan</th><th>Masuk</th><th>Keluar</th></tr>' +
      h.list.map(function (t) { var m = U.masuk(t); return '<tr>' + td(t.tanggal) + td(t.jenis) + td(t.kategori) + td(t.pihak) + td(t.keterangan) + '<td>' + (m ? t.nominal : '') + '</td><td>' + (m ? '' : t.nominal) + '</td></tr>'; }).join('');
    return '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">' + rows + '</table></body></html>';
  }

  function emailModal(mode, tgl) {
    var mo = U.modal({ judul: 'Kirim Laporan via Email', isi: '<p style="margin:0 0 12px;color:var(--ink2)">Laporan <b>' + (mode === 'harian' ? U.tgl(tgl) : U.bulanNama(tgl)) + '</b> dikirim sebagai lampiran PDF dari server (maks. 5 penerima).</p><div class="fld"><label class="lb" for="em">Alamat email penerima</label><input class="inp" id="em" type="text" placeholder="bendahara@contoh.com, ketua@contoh.com" autocomplete="off"><p class="emsg" id="eem" hidden></p></div>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>' + ic('surat', 'sm') + 'Kirim</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    var y = mo.querySelector('[data-y]');
    y.onclick = function () {
      var v = mo.querySelector('#em').value, er = mo.querySelector('#eem'); er.hidden = true; U.sibuk(y, true);
      T('laporan.email', { tipe: mode, periode: tgl, kepada: v }).then(function (r) { mo.tutup(); U.toast('Laporan terkirim ke ' + r.terkirim + ' penerima', 'ok'); }, function (e) { U.sibuk(y, false); er.hidden = false; er.textContent = e.message; });
    };
  }

  function daftarLaporan(mode) {
    R.daftar('laporan-' + mode, {
      kerangka: 'tabel',
      muat: function () { return [['trx.all', {}]]; },
      render: function (ctx, d) {
        var st = ctx.st, bulan = mode === 'bulanan';
        if (ctx.q.tgl) st.tgl = ctx.q.tgl;
        if (!st.tgl) st.tgl = bulan ? U.hariIni().slice(0, 7) : U.hariIni();
        var h = hitung(d[0], mode, st.tgl), bisaEmail = S.me.role !== 'masjid';
        return '<div class="card mb noprint" style="display:flex;gap:20px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div><h1 style="font-size:28px">Laporan Kas</h1><p style="margin:4px 0 0;color:var(--ink2)">Rekapitulasi transparan arus kas harian &amp; bulanan</p></div>' +
        '<div class="seg pri" style="min-width:260px"><a href="#/laporan-harian" class="' + (!bulan ? 'on' : '') + '">Laporan Harian</a><a href="#/laporan-bulanan" class="' + (bulan ? 'on' : '') + '">Laporan Bulanan</a></div>' +
        '<div class="fin"><button class="btn sm" id="pv" aria-label="Sebelumnya">' + ic('kiri', 'sm') + '</button><input class="inp" id="tg" type="' + (bulan ? 'month' : 'date') + '" value="' + st.tgl + '" style="width:auto;height:40px"><button class="btn sm" id="nx" aria-label="Berikutnya">' + ic('kanan', 'sm') + '</button></div>' +
        '<div class="fin"><button class="btn pri" id="pdf">' + ic('cetak', 'sm') + 'Unduh PDF</button><button class="btn" id="xls">' + ic('tabel', 'sm') + 'Unduh Excel</button>' + (bisaEmail ? '<button class="btn ghost" id="eml">' + ic('surat', 'sm') + 'Kirim Email</button>' : '') + '</div></div>' +
        '<div class="cg c4 mb noprint"><div class="card"><div class="stat"><div><div class="k">Saldo Awal</div><div class="v tab-num" style="font-size:24px">' + U.rp(h.awal) + '</div><div class="n">Posisi awal periode</div></div><span class="bub blue">' + ic('dompet') + '</span></div></div>' +
        '<div class="card"><div class="stat"><div><div class="k">Total Masuk</div><div class="v plus tab-num" style="font-size:24px">+ ' + U.rp(h.ag.masuk) + '</div><div class="n">' + esc(h.topIn || 'Belum ada pemasukan') + '</div></div><span class="bub in">' + ic('bawah') + '</span></div></div>' +
        '<div class="card"><div class="stat"><div><div class="k">Total Keluar</div><div class="v minus tab-num" style="font-size:24px">- ' + U.rp(h.ag.keluar) + '</div><div class="n">' + esc(h.topOut || 'Belum ada pengeluaran') + '</div></div><span class="bub out">' + ic('atas') + '</span></div></div>' +
        '<div class="card accent"><div class="stat"><div><div class="k">Saldo Akhir</div><div class="v tab-num" style="font-size:24px">' + U.rp(h.akhir) + '</div><div class="n" style="color:var(--gold-i)">Saldo kas bersih periode ini</div></div><span class="bub gold">' + ic('dompet') + '</span></div></div></div>' + kertas(mode, st.tgl, h);
      },
      pasang: function (ctx, d) {
        var st = ctx.st, bulan = mode === 'bulanan', div = ctx.div, trx = d[0], g = function (i) { return div.querySelector(i); };
        var ganti = function (v) { if (!v) return; st.tgl = v; R.tampil(true); };
        g('#tg').onchange = function () { ganti(this.value); };
        var geser = function (n) { var v = st.tgl; if (bulan) return ganti(U.geserBulan(v, n)); var dt = new Date(v + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n); ganti(dt.toISOString().slice(0, 10)); };
        g('#pv').onclick = function () { geser(-1); }; g('#nx').onclick = function () { geser(1); };
        g('#pdf').onclick = function () { var j = document.title; document.title = namaLap(mode, st.tgl); window.print(); setTimeout(function () { document.title = j; }, 800); };
        g('#xls').onclick = function () { U.unduh(namaLap(mode, st.tgl) + '.xls', excel(mode, st.tgl, hitung(trx, mode, st.tgl)), 'application/vnd.ms-excel;charset=utf-8'); };
        if (g('#eml')) g('#eml').onclick = function () { emailModal(mode, st.tgl); };
      }
    });
  }
  daftarLaporan('harian'); daftarLaporan('bulanan');

  /* ================= STATISTIK ================= */
  function rentang(st) {
    var hari = U.hariIni(), bln = hari.slice(0, 7);
    if (st.r === '3bulan') return [U.geserBulan(bln, -2) + '-01', hari];
    if (st.r === 'tahun') return [hari.slice(0, 4) + '-01-01', hari];
    if (st.r === 'custom' && st.a && st.b) return [st.a, st.b];
    return [bln + '-01', hari];
  }
  R.daftar('statistik', {
    kerangka: 'dash',
    muat: function () { return [['trx.all', {}]]; },
    render: function (ctx, d) {
      var st = ctx.st; st.r = st.r || 'bulan'; var trx = d[0], rg = rentang(st), list = U.antara(trx, rg[0], rg[1]), ag = U.agg(list);
      var hari = Math.round((new Date(rg[1]) - new Date(rg[0])) / 864e5) + 1, lab = [], m = [], k = [], i;
      if (hari <= 62) {
        var dm = {}, dk = {}; list.forEach(function (t) { var o = U.masuk(t) ? dm : dk; o[t.tanggal] = (o[t.tanggal] || 0) + t.nominal; });
        for (i = 0; i < hari; i++) { var dt = new Date(new Date(rg[0] + 'T00:00:00Z').getTime() + i * 864e5).toISOString().slice(0, 10); lab.push((+dt.slice(8)) + ' ' + U.bulanS(dt)); m.push(dm[dt] || 0); k.push(dk[dt] || 0); }
      } else {
        var y0 = rg[0].slice(0, 7), n = 0; for (var ym = y0; ym <= rg[1].slice(0, 7) && n < 36; ym = U.geserBulan(ym, 1), n++) { var a = U.agg(list.filter(function (t) { return t.tanggal.slice(0, 7) === ym; })); lab.push(U.bulanS(ym) + ' ' + ym.slice(2, 4)); m.push(a.masuk); k.push(a.keluar); }
      }
      var bln = U.hariIni().slice(0, 7), bl = [], bv = [];
      for (i = 5; i >= 0; i--) { var y2 = U.geserBulan(bln, -i); bl.push(U.bulanS(y2)); bv.push(U.agg(U.antara(trx, y2 + '-01', y2 + '-31')).infaq); }
      var tumbuh = bv[4] > 0 ? (bv[5] - bv[4]) / bv[4] * 100 : null;
      var tot = ag.masuk + ag.keluar, parts = [{ n: 'Infaq', v: ag.infaq, c: C.infaq }, { n: 'Pemasukan', v: ag.pemasukan, c: C.pem }, { n: 'Pengeluaran', v: ag.keluar, c: C.out }];
      var kat = {}; list.forEach(function (t) { var x = kat[t.kategori + '|' + t.jenis] = kat[t.kategori + '|' + t.jenis] || { n: t.kategori, j: t.jenis, v: 0 }; x.v += t.nominal; });
      var top = Object.keys(kat).map(function (x) { return kat[x]; }).sort(function (p, q) { return q.v - p.v; }).slice(0, 5), mx = top.length ? top[0].v : 1;
      var chip = function (id, t) { return '<button class="chip ' + (st.r === id ? 'on' : '') + '" data-r="' + id + '">' + t + '</button>'; };
      return '<div class="ph"><div><h1>Statistik Keuangan</h1><p>Analisis tren arus kas, infaq, dan komposisi kategori</p></div><div class="chips" id="rg">' + chip('bulan', 'Bulan Ini') + chip('3bulan', '3 Bulan') + chip('tahun', 'Tahun Ini') + chip('custom', ic('laporan-harian', 'sm') + ' Custom') + '</div></div>' +
        (st.r === 'custom' ? '<div class="card mb" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><span>Periode:</span><input class="inp" type="date" id="ra" value="' + (st.a || rg[0]) + '" style="width:auto"><span>sampai</span><input class="inp" type="date" id="rb" value="' + (st.b || rg[1]) + '" style="width:auto"></div>' : '') +
        '<div class="cg c2 mb"><div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3>Tren Pemasukan vs Pengeluaran</h3><div class="sub">Perbandingan arus kas ' + (hari <= 62 ? 'harian' : 'bulanan') + ' periode berjalan</div></div><div class="legend"><span><i style="background:' + C.pem + '"></i>Pemasukan</span><span><i style="background:' + C.out + '"></i>Pengeluaran</span></div></div>' +
        U.garis(lab, [{ n: 'Pemasukan', v: m, c: C.pem }, { n: 'Pengeluaran', v: k, c: C.out }], { id: 's', h: 300, label: 'Tren pemasukan dan pengeluaran' }) + '</div>' +
        '<div class="card"><div style="display:flex;justify-content:space-between"><div><h3>Komposisi Kategori</h3><div class="sub">Distribusi dana berdasarkan jenis transaksi</div></div></div><div class="donutw" style="margin-top:14px">' + U.donat(parts, U.rpS(tot), 'Total Arus Kas') + '<div class="dl">' +
        parts.map(function (p) { return '<div class="it"><span><i style="background:' + p.c + '"></i>' + p.n + '</span><span style="text-align:right"><b class="tab-num">' + U.rp(p.v) + '</b><br><span class="small mut">' + (tot ? (p.v / tot * 100).toFixed(1).replace('.', ',') : '0') + '%</span></span></div>'; }).join('') + '</div></div></div></div>' +
        '<div class="cg c2"><div class="card"><div style="display:flex;justify-content:space-between;gap:10px"><div><h3>Infaq per Bulan</h3><div class="sub">Akumulasi penerimaan infaq 6 bulan terakhir</div></div>' + (tumbuh === null ? '' : '<span class="badge infaq" style="height:fit-content">' + (tumbuh >= 0 ? '+' : '') + tumbuh.toFixed(1).replace('.', ',') + '%</span>') + '</div>' + U.batang(bl, bv, { c: C.infaq, label: 'Infaq per bulan' }) + '</div>' +
        '<div class="card"><div><h3>Top 5 Kategori</h3><div class="sub">Peringkat kategori dengan nominal tertinggi</div></div><div class="bars">' +
        (top.length ? top.map(function (t, i) { return '<div class="b"><div class="bt"><span><em>' + (i + 1) + '</em><span style="overflow:hidden;text-overflow:ellipsis">' + esc(t.n) + '</span></span><span class="tab-num">' + U.rp(t.v) + '</span></div><div class="tr"><i style="width:' + Math.max(3, t.v / mx * 100) + '%;background:' + (t.j === 'Infaq' ? C.infaq : t.j === 'Pemasukan' ? C.pem : C.out) + '"></i></div></div>'; }).join('') : kosong('Belum ada data pada periode ini.')) + '</div></div></div>';
    },
    pasang: function (ctx) {
      var st = ctx.st;
      ctx.div.querySelector('#rg').onclick = function (e) { var b = e.target.closest('[data-r]'); if (!b) return; st.r = b.getAttribute('data-r'); if (st.r === 'custom' && !st.a) { var g = rentang({ r: 'bulan' }); st.a = g[0]; st.b = g[1]; } R.tampil(true); };
      var a = ctx.div.querySelector('#ra'), b = ctx.div.querySelector('#rb');
      if (a) { a.onchange = function () { st.a = a.value; R.tampil(true); }; b.onchange = function () { st.b = b.value; R.tampil(true); }; }
    }
  });
})();
