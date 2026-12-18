/* pages4.js — Impor Data (dari Google Sheets lain atau berkas CSV). Hanya Pengurus. */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, R = Router;
  var ST = null;   /* { mode, sumber, rows, nama, tab, peta, hasil } */
  var KOLOM = [['tanggal', 'Tanggal', true], ['keterangan', 'Keterangan', false], ['masuk', 'Kolom Masuk', false], ['keluar', 'Kolom Keluar', false], ['nominal', 'Nominal (satu kolom)', false], ['jenis', 'Jenis (opsional)', false]];

  /* CSV: pemisah , ; atau tab, tanda kutip ganda */
  function parseCsv(t) {
    t = String(t).replace(/^\uFEFF/, '');
    var baris1 = t.split(/\r?\n/, 1)[0], sep = ',';
    [';', '\t'].forEach(function (s) { if (baris1.split(s).length > baris1.split(sep).length) sep = s; });
    var rows = [], r = [], c = '', q = false, i, ch;
    for (i = 0; i < t.length; i++) {
      ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { r.push(c); c = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); c = ''; rows.push(r); r = []; }
      else c += ch;
    }
    if (c !== '' || r.length) { r.push(c); rows.push(r); }
    return rows.filter(function (x) { return x.some(function (v) { return String(v).trim() !== ''; }); });
  }

  function badan() {
    var s = ST || {};
    return '<div class="ph"><div><h1>Impor Data</h1><p>Tambahkan transaksi dari spreadsheet atau berkas lain. Aman diulang: data yang sama tidak akan dobel.</p></div></div>' +
      '<div class="card" style="padding:20px"><h3 style="margin:0 0 4px">1. Pilih sumber data</h3>' +
      '<p class="small" style="margin:0 0 14px;color:var(--t2)">Spreadsheet sumber hanya dibaca, tidak pernah diubah.</p>' +
      '<div class="seg pri" id="imod" style="max-width:360px"><button class="' + (s.mode !== 'csv' ? 'on' : '') + '" data-m="sheet">Google Sheets</button><button class="' + (s.mode === 'csv' ? 'on' : '') + '" data-m="csv">Berkas CSV</button></div>' +
      (s.mode === 'csv'
        ? '<div class="fld" style="margin-top:14px"><label class="lb" for="icsv">Berkas CSV (dari Excel: Simpan Sebagai → CSV)</label><input class="inp" type="file" id="icsv" accept=".csv,text/csv,text/plain"></div>'
        : '<div class="fld" style="margin-top:14px"><label class="lb" for="isrc">Tautan atau ID Google Sheets</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input class="inp" id="isrc" style="flex:1;min-width:220px" autocomplete="off" spellcheck="false" placeholder="https://docs.google.com/spreadsheets/d/…/edit" value="' + esc(s.sumber || '') + '"><button class="btn pri" id="ibaca">Baca</button></div>' +
          '<p class="small" style="margin:8px 0 0;color:var(--t2)">Spreadsheet harus bisa dibuka oleh akun Google pemilik aplikasi ini (minimal “Lihat”). Judul kolom dikenali otomatis, mis. Tanggal, Keterangan, Masuk, Keluar.</p></div>') +
      '</div><div id="ihasil"></div>';
  }

  function hasil() {
    var h = ST && ST.hasil, el = $('#ihasil'); if (!el) return;
    if (!h) { el.innerHTML = ''; return; }
    var opt = function (idx) { return '<option value="-1">— tidak dipakai —</option>' + h.header.map(function (x, i) { return '<option value="' + i + '"' + (idx === i ? ' selected' : '') + '>' + esc(x || ('Kolom ' + (i + 1))) + '</option>'; }).join(''); };
    var tabs = h.tabs && h.tabs.length > 1 ? '<div class="fld" style="max-width:320px;margin-bottom:12px"><label class="lb" for="itab">Tab</label><select class="sel" id="itab">' + h.tabs.map(function (t) { return '<option' + (t === h.tab ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' : '';
    var map = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">' + KOLOM.map(function (k) {
      return '<div class="fld"><label class="lb">' + k[1] + (k[2] ? ' *' : '') + '</label><select class="sel" data-k="' + k[0] + '">' + opt(h.pemetaan[k[0]]) + '</select></div>'; }).join('') + '</div>';
    var tbl = h.contoh.length ? '<div style="overflow:auto;margin-top:12px"><table class="t" style="width:100%;font-size:13px"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Keterangan</th><th style="text-align:right">Nominal</th></tr></thead><tbody>' +
      h.contoh.map(function (x) { return '<tr><td>' + U.tgl(x.tanggal) + '</td><td>' + U.badge(x.jenis) + '</td><td>' + esc(x.keterangan || '—') + '</td><td style="text-align:right">' + U.rp(x.nominal) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (h.baru > h.contoh.length ? '<p class="small" style="color:var(--t2)">Menampilkan ' + h.contoh.length + ' dari ' + h.baru + ' baris yang akan ditambahkan.</p>' : '') : '';
    var salah = h.contoh_salah.length ? '<details style="margin-top:12px"><summary class="small" style="cursor:pointer">' + h.tidak_valid + ' baris dilewati karena tidak valid (lihat contoh)</summary><ul class="small" style="margin:8px 0 0;padding-left:18px">' +
      h.contoh_salah.map(function (x) { return '<li>Baris ' + x.baris + ': ' + esc(x.alasan) + ' <span style="color:var(--t2)">(' + esc(x.isi) + ')</span></li>'; }).join('') + '</ul></details>' : '';
    var st = function (k, v, c) { return '<div class="card"><div class="k">' + k + '</div><div class="v" style="margin-top:6px;' + (c ? 'color:' + c : '') + '">' + v + '</div></div>'; };
    el.innerHTML = '<div class="card" style="padding:20px;margin-top:16px"><h3 style="margin:0 0 4px">2. Periksa pemetaan kolom</h3><p class="small" style="margin:0 0 12px;color:var(--t2)">' + esc(h.nama) + ' · ' + h.total + ' baris data</p>' + tabs + map +
      (h.pesan ? '<p class="emsg" style="margin-top:10px">' + esc(h.pesan) + '</p>' : '') + '</div>' +
      '<div class="cg c4" style="margin-top:16px">' + st('Akan ditambahkan', h.baru, 'var(--in,#0f766e)') + st('Sudah ada (dilewati)', h.duplikat) + st('Tidak valid', h.tidak_valid, h.tidak_valid ? '#dc2626' : '') + st('Total Pemasukan / Pengeluaran', '<span style="font-size:.7em">' + U.rp(h.masuk) + ' / ' + U.rp(h.keluar) + '</span>') + '</div>' +
      '<div class="card" style="padding:20px;margin-top:16px"><h3 style="margin:0 0 4px">3. Jalankan impor</h3>' + (h.baru ? '' : '<p class="small" style="color:var(--t2)">Tidak ada data baru untuk ditambahkan.</p>') + tbl + salah +
      '<div style="margin-top:16px"><button class="btn pri" id="ijalan"' + (h.baru && h.siap ? '' : ' disabled') + '>' + ic('unduh', 'sm') + 'Impor ' + h.baru + ' transaksi</button></div></div>';
    el.querySelectorAll('select[data-k]').forEach(function (s) { s.onchange = function () { ST.peta = ST.peta || {}; ST.peta[this.getAttribute('data-k')] = +this.value; pindai(); }; });
    var tb = $('#itab'); if (tb) tb.onchange = function () { ST.tab = this.value; ST.peta = null; pindai(); };
    $('#ijalan').onclick = jalan;
  }

  function muatan() { var p = ST.mode === 'csv' ? { rows: ST.rows, nama: ST.nama } : { sumber: ST.sumber, tab: ST.tab }; if (ST.peta) p.pemetaan = ST.peta; return p; }
  function pindai() {
    var b = $('#ibaca'); U.sibuk(b, true); var el = $('#ihasil'); if (el && ST.hasil) el.style.opacity = '.5';
    return T('import.pindai', muatan()).then(function (h) { ST.hasil = h; if (!ST.tab) ST.tab = h.tab; hasil(); var e2 = $('#ihasil'); if (e2) e2.style.opacity = ''; }, function (er) { ST.hasil = null; hasil(); U.toast(er.message, 'err'); })
      .then(function () { U.sibuk(b, false); });
  }
  function jalan() {
    var b = $('#ijalan'), h = ST.hasil;
    U.konfirmasi('Impor ' + h.baru + ' transaksi?', 'Pemasukan ' + U.rp(h.masuk) + ' dan pengeluaran ' + U.rp(h.keluar) + ' akan ditambahkan ke kas. Impor ulang tidak akan membuat data ganda.', 'Ya, impor').then(function (ya) {
      if (!ya) return; U.sibuk(b, true);
      T('import.jalankan', muatan(), { sesudah: [['trx.all', {}]] }).then(function (r) {
        U.toast(r.ditambah + ' transaksi diimpor' + (r.duplikat ? ', ' + r.duplikat + ' sudah ada' : ''));
        ST.hasil = null; ST.peta = null; var e = $('#ihasil');
        if (e) e.innerHTML = '<div class="card empty" style="margin-top:16px">' + ic('centang') + '<h3>Impor selesai</h3><p>' + r.ditambah + ' transaksi ditambahkan, ' + r.duplikat + ' sudah ada, ' + r.tidak_valid + ' dilewati.</p><a class="btn pri" href="#/transaksi">Lihat Daftar Transaksi</a></div>';
      }, function (er) { U.sibuk(b, false); U.toast(er.message, 'err'); });
    });
  }

  R.daftar('impor', {
    kerangka: 'tabel', statis: true, cari: 'Impor Data',
    muat: function () { return []; },
    render: function () { ST = ST || { mode: 'sheet' }; return badan(); },
    pasang: function (ctx) {
      var div = ctx.div;
      var tampil = function () { div.innerHTML = badan(); pasangUlang(); hasil(); };
      function pasangUlang() {
        div.querySelectorAll('#imod button').forEach(function (b) { b.onclick = function () { ST = { mode: b.getAttribute('data-m') }; tampil(); }; });
        var bc = $('#ibaca'); if (bc) { bc.onclick = function () { var v = $('#isrc').value.trim(); if (!v) return U.toast('Tempel tautan Google Sheets dulu', 'err'); ST.sumber = v; ST.tab = ''; ST.peta = null; pindai(); }; $('#isrc').onkeydown = function (e) { if (e.key === 'Enter') bc.click(); }; }
        var fc = $('#icsv'); if (fc) fc.onchange = function () {
          var f = this.files[0]; if (!f) return; if (f.size > 4e6) return U.toast('Berkas terlalu besar (maks 4 MB)', 'err');
          var rd = new FileReader(); rd.onload = function () { var rows = parseCsv(rd.result); if (rows.length < 2) return U.toast('Berkas kosong atau tanpa baris data', 'err'); ST.rows = rows; ST.nama = f.name; ST.peta = null; pindai(); }; rd.readAsText(f);
        };
      }
      pasangUlang(); hasil();
    }
  });
})();
