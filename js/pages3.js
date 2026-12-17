/* pages3.js — Kelola Pengguna, Kategori, Log Perubahan */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, R = Router;
  var AVC = ['', 'gold', 'blue'];
  function kosong(t) { return '<div class="empty">' + ic('kosong') + '<p>' + esc(t) + '</p></div>'; }

  /* ================= PENGGUNA ================= */
  function tampilPin(judul, nama, pin) {
    var mo = U.modal({ judul: judul, tanpaFokus: true, isi: '<p style="margin:0 0 12px">PIN untuk <b>' + esc(nama) + '</b>. PIN hanya ditampilkan <b>sekali</b>. Catat dan sampaikan langsung kepada yang bersangkutan.</p><div class="pinbox tab-num">' + esc(pin) + '</div>', tombol: '<button class="btn" data-c>' + ic('salin', 'sm') + 'Salin PIN</button><button class="btn pri" data-t>Selesai</button>' });
    mo.querySelector('[data-c]').onclick = function () { U.toast(U.salin(pin) ? 'PIN disalin' : 'Salin manual: ' + pin); };
    mo.querySelector('[data-t]').onclick = mo.tutup;
  }
  function formUser(u) {
    var edit = !!u, diri = edit && u.id === S.me.id;
    var mo = U.modal({ judul: edit ? 'Ubah Pengguna' : 'Tambah Pengguna', isi: '<form id="fu" autocomplete="off" novalidate><div class="fld"><label class="lb">Nama lengkap</label><input class="inp" name="nama" maxlength="60" value="' + esc(u ? u.nama : '') + '"></div><div class="fld"><label class="lb">Username</label><input class="inp" name="username" maxlength="24" autocapitalize="none" value="' + esc(u ? u.username : '') + '"><div class="help">Huruf kecil, angka, titik atau strip (3–24 karakter).</div></div><div class="fld"><label class="lb">Peran</label><select class="sel" name="role"' + (diri ? ' disabled' : '') + '>' +
      ['pengurus', 'ku', 'masjid'].map(function (r) { return '<option value="' + r + '"' + (u && u.role === r ? ' selected' : '') + '>' + U.roleNama[r] + (r === 'pengurus' ? ' (admin penuh)' : r === 'masjid' ? ' (hanya melihat)' : ' (input kas)') + '</option>'; }).join('') + '</select></div>' +
      (diri ? '' : '<div class="fld"><label class="lb">' + (edit ? 'PIN baru (opsional)' : 'PIN (6 digit, kosongkan untuk dibuatkan otomatis)') + '</label><input class="inp" name="pin" inputmode="numeric" maxlength="6" placeholder="••••••"></div>') + '<p class="emsg" id="eu" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
    var kirim = function () {
      var e = mo.querySelector('#eu'); e.hidden = true;
      var p = { nama: f.nama.value, username: f.username.value, role: diri ? u.role : f.role.value, pin: f.pin ? f.pin.value : '' }; if (edit) p.id = u.id;
      U.sibuk(y, true);
      T('user.save', p, { sesudah: [['user.list', {}]] }).then(function (r) { mo.tutup(); U.toast(edit ? 'Pengguna diperbarui' : 'Pengguna ditambahkan', 'ok'); R.muatUlang(); if (r.pin) tampilPin('PIN Pengguna Baru', p.nama, r.pin); }, function (er) { U.sibuk(y, false); e.hidden = false; e.textContent = er.message; });
    };
    y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
  }
  R.daftar('pengguna', {
    kerangka: 'tabel', cari: 'Cari nama atau username…',
    muat: function () { return [['user.list', {}]]; },
    ubahCari: function (ctx) { ctx.st.hal = 1; isiUser(ctx); },
    render: function (ctx, d) {
      var us = d[0], aktif = us.filter(function (u) { return u.aktif; }).length, ku = us.filter(function (u) { return u.role === 'ku'; }).length, st = ctx.st, p = S.profil || {};
      var kt = function (t, v, i, c) { return '<div class="card"><div class="stat"><div><div class="k">' + t + '</div><div class="v" style="margin-top:6px">' + v + '</div></div><span class="bub ' + c + '">' + ic(i) + '</span></div></div>'; };
      var f = function (r, t) { return '<button class="chip ' + ((st.rl || '') === r ? 'on' : '') + '" data-r="' + r + '">' + t + '</button>'; };
      var pf = function (k, l, ph) { return '<div class="fld"><label class="lb">' + l + '</label><input class="inp" data-pf="' + k + '" maxlength="120" value="' + esc(p[k] || '') + '" placeholder="' + esc(ph || '') + '"></div>'; };
      return '<div class="ph"><div><h1>Kelola Pengguna</h1><p>Atur akses pengurus, KU Kelompok, dan pengurus masjid</p></div><button class="btn pri" id="tb">' + ic('user-plus') + 'Tambah Pengguna</button></div>' +
        '<div class="cg c3 mb">' + kt('Total Pengguna', us.length, 'pengguna', 'in') + kt('Pengguna Aktif', aktif, 'perisai', 'in') + kt('KU Kelompok', ku, 'dompet', 'gold') + '</div>' +
        '<div class="card flush mb"><div class="toolbar"><div class="chips" id="fr">' + f('', 'Semua') + f('pengurus', 'Pengurus') + f('ku', 'KU Kelompok') + f('masjid', 'Pengurus Masjid') + '</div><span class="mut" id="ju" style="margin-left:auto"></span></div><div id="du"></div></div>' +
        '<div class="card"><h3>Pengaturan Laporan</h3><div class="sub" style="margin-bottom:14px">Nama dan tanda tangan yang tercetak pada Laporan Harian &amp; Bulanan</div><div class="grid2">' + pf('nama_kelompok', 'Nama kelompok / masjid') + pf('alamat', 'Alamat / keterangan', 'Masjid Al-Ikhlas, Kec. Sungai Melayu') + pf('jabatan_ku', 'Jabatan penandatangan 1', 'KU Kelompok') + pf('nama_ku', 'Nama penandatangan 1') + pf('jabatan_pengurus', 'Jabatan penandatangan 2', 'Ketua Pengurus') + pf('nama_pengurus', 'Nama penandatangan 2') + '</div><button class="btn pri" id="spf">Simpan Pengaturan</button></div>';
    },
    pasang: function (ctx, d) {
      var st = ctx.st, div = ctx.div; isiUser(ctx);
      div.querySelector('#tb').onclick = function () { formUser(null); };
      div.querySelector('#fr').onclick = function (e) { var b = e.target.closest('[data-r]'); if (!b) return; st.rl = b.getAttribute('data-r'); U.$$('#fr .chip', div).forEach(function (c) { c.classList.toggle('on', c === b); }); isiUser(ctx); };
      div.querySelector('#spf').onclick = function () {
        var p = {}; U.$$('[data-pf]', div).forEach(function (i) { p[i.getAttribute('data-pf')] = i.value; }); var b = this; U.sibuk(b, true);
        T('profil.save', p, { sesudah: [['auth.boot', {}]] }).then(function () { U.sibuk(b, false); U.toast('Pengaturan laporan disimpan', 'ok'); }, function (er) { U.sibuk(b, false); U.toast(er.message, 'err'); });
      };
      div.querySelector('#du').onclick = function (e) {
        var cur = Data.ada('user.list', {}), us = cur ? cur.d : d[0];
        var ed = e.target.closest('[data-edit]'); if (ed) { formUser(us.filter(function (u) { return u.id === ed.getAttribute('data-edit'); })[0]); return; }
        var rs = e.target.closest('[data-reset]'); if (rs) {
          var u = us.filter(function (x) { return x.id === rs.getAttribute('data-reset'); })[0];
          U.konfirmasi('Reset PIN?', 'PIN lama <b>' + esc(u.nama) + '</b> tidak berlaku lagi dan PIN baru dibuat otomatis. Perangkat yang sedang masuk akan keluar.', 'Reset PIN').then(function (y) { if (y) T('user.resetpin', { id: u.id }, { sesudah: [['user.list', {}]] }).then(function (r) { tampilPin('PIN Baru', u.nama, r.pin); }, function (er) { U.toast(er.message, 'err'); }); });
        }
      };
      div.querySelector('#du').onchange = function (e) {
        var t = e.target.closest('[data-tog]'); if (!t) return; var id = t.getAttribute('data-tog'), nilai = t.checked;
        T('user.toggle', { id: id }, { sesudah: [['user.list', {}]] }).then(function () { U.toast(nilai ? 'Pengguna diaktifkan' : 'Pengguna dinonaktifkan', 'ok'); R.muatUlang(); }, function (er) { t.checked = !nilai; U.toast(er.message, 'err'); });
      };
    }
  });
  function isiUser(ctx) {
    var cur = Data.ada('user.list', {}); if (!cur || !ctx.div) return; var st = ctx.st, q = (st.q || '').toLowerCase();
    var us = cur.d.filter(function (u) { return (!st.rl || u.role === st.rl) && (!q || (u.nama + ' ' + u.username).toLowerCase().indexOf(q) >= 0); });
    ctx.div.querySelector('#ju').textContent = 'Menampilkan ' + us.length + ' pengguna';
    ctx.div.querySelector('#du').innerHTML = '<div class="lst"><div class="lh g-usr"><div>Nama</div><div>Username</div><div>Peran</div><div>Status</div><div class="r">Aksi</div></div>' +
      (us.length ? us.map(function (u, i) { var diri = u.id === S.me.id; return '<div class="lr g-usr"><div class="cl" style="display:flex;gap:12px;align-items:center"><span class="av ' + AVC[i % 3] + '">' + esc(U.inisial(u.nama)) + '</span><div style="min-width:0"><b class="t">' + esc(u.nama) + (diri ? ' <span class="small mut">(Anda)</span>' : '') + '</b><div class="small mut" style="display:none">@' + esc(u.username) + '</div></div></div><div class="cl hide-m mut">@' + esc(u.username) + '</div><div class="cl"><span class="role ' + u.role + '">' + U.roleNama[u.role] + '</span></div><div class="cl hide-m"><label class="sw"><input type="checkbox" data-tog="' + esc(u.id) + '" ' + (u.aktif ? 'checked' : '') + (diri ? ' disabled' : '') + ' aria-label="Aktif"><i></i></label></div><div class="cl r"><button class="iconbtn" data-edit="' + esc(u.id) + '" aria-label="Ubah">' + ic('pensil', 'sm') + '</button><button class="iconbtn" data-reset="' + esc(u.id) + '" aria-label="Reset PIN">' + ic('reset', 'sm') + '</button></div></div>'; }).join('') : kosong('Tidak ada pengguna yang cocok.')) + '</div>';
  }

  /* ================= KATEGORI ================= */
  function formKat(k) {
    var edit = !!k, jenis = k ? k.jenis : 'Masuk';
    var mo = U.modal({ judul: edit ? 'Ubah Kategori' : 'Tambah Kategori', isi: '<form id="fk" novalidate><div class="fld"><label class="lb">Nama kategori</label><input class="inp" name="nama" maxlength="60" value="' + esc(k ? k.nama : '') + '"></div><div class="fld"><label class="lb">Jenis</label><div class="seg pri" id="sk"><button type="button" data-j="Masuk" class="' + (jenis === 'Masuk' ? 'on' : '') + '">Pemasukan / Infaq</button><button type="button" data-j="Keluar" class="' + (jenis === 'Keluar' ? 'on' : '') + '">Pengeluaran</button></div></div><p class="emsg" id="ek" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    mo.querySelector('#sk').onclick = function (e) { var b = e.target.closest('[data-j]'); if (!b) return; jenis = b.getAttribute('data-j'); U.$$('#sk button', mo).forEach(function (x) { x.classList.toggle('on', x === b); }); };
    var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
    var kirim = function () {
      var e = mo.querySelector('#ek'); e.hidden = true; U.sibuk(y, true);
      var p = { nama: f.nama.value, jenis: jenis }; if (edit) p.id = k.id;
      T('kategori.save', p, { sesudah: [['auth.boot', {}], ['trx.all', {}]] }).then(function () { mo.tutup(); U.toast('Kategori tersimpan', 'ok'); R.muatUlang(); }, function (er) { U.sibuk(y, false); e.hidden = false; e.textContent = er.message; });
    };
    y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
  }
  R.daftar('kategori', {
    kerangka: 'tabel', cari: 'Cari kategori…',
    muat: function () { return [['trx.all', {}]]; },
    ubahCari: function (ctx) { var h = ctx.div && ctx.div.querySelector('#kk'); if (h) h.innerHTML = kolom(ctx); },
    render: function (ctx) { return '<div class="ph"><div><h1>Kelola Kategori</h1><p>Atur kategori pemasukan, infaq, dan pengeluaran</p></div><button class="btn pri" id="tk">' + ic('tambah') + 'Tambah Kategori</button></div><div class="cg c2" id="kk">' + kolom(ctx) + '</div>'; },
    pasang: function (ctx) {
      var div = ctx.div; div.querySelector('#tk').onclick = function () { formKat(null); };
      div.querySelector('#kk').onclick = function (e) {
        var ed = e.target.closest('[data-edit]'); if (ed) { formKat(S.kategori.filter(function (k) { return k.id === ed.getAttribute('data-edit'); })[0]); return; }
        var dl = e.target.closest('[data-del]'); if (dl) {
          var k = S.kategori.filter(function (x) { return x.id === dl.getAttribute('data-del'); })[0];
          U.konfirmasi('Hapus kategori?', 'Kategori <b>' + esc(k.nama) + '</b> akan dihapus.', 'Hapus', true).then(function (y) { if (y) T('kategori.hapus', { id: k.id }, { sesudah: [['auth.boot', {}]] }).then(function () { U.toast('Kategori dihapus', 'ok'); R.muatUlang(); }, function (er) { U.toast(er.message, 'err'); }); });
        }
      };
      div.querySelector('#kk').onchange = function (e) {
        var t = e.target.closest('[data-tog]'); if (!t) return; var nilai = t.checked;
        T('kategori.toggle', { id: t.getAttribute('data-tog') }, { sesudah: [['auth.boot', {}]] }).then(function () { U.toast(nilai ? 'Kategori diaktifkan' : 'Kategori dinonaktifkan', 'ok'); R.muatUlang(); }, function (er) { t.checked = !nilai; U.toast(er.message, 'err'); });
      };
    }
  });
  function kolom(ctx) {
    var cur = Data.ada('trx.all', {}), pakai = {}, q = (ctx.st.q || '').toLowerCase();
    (cur ? cur.d : []).forEach(function (t) { pakai[t.kategori] = (pakai[t.kategori] || 0) + 1; });
    return [['Masuk', 'Pemasukan & Infaq', 'in'], ['Keluar', 'Pengeluaran', 'out']].map(function (g) {
      var ks = S.kategori.filter(function (k) { return k.jenis === g[0] && (!q || k.nama.toLowerCase().indexOf(q) >= 0); });
      return '<div class="card flush lst"><div style="padding:18px 22px;display:flex;gap:12px;align-items:center"><span class="bub ' + g[2] + '">' + ic(g[0] === 'Masuk' ? 'bawah' : 'atas') + '</span><div><h3>' + g[1] + '</h3><div class="sub">' + ks.length + ' kategori</div></div></div>' +
        (ks.length ? ks.map(function (k) { var n = pakai[k.nama] || 0; return '<div class="lr" style="grid-template-columns:1fr auto auto"><div class="cl"><b class="t">' + esc(k.nama) + '</b><div class="small mut">' + n + ' transaksi</div></div><label class="sw"><input type="checkbox" data-tog="' + esc(k.id) + '" ' + (k.aktif ? 'checked' : '') + ' aria-label="Aktif"><i></i></label><div class="cl r" style="white-space:nowrap"><button class="iconbtn" data-edit="' + esc(k.id) + '" aria-label="Ubah">' + ic('pensil', 'sm') + '</button><button class="iconbtn" data-del="' + esc(k.id) + '" aria-label="Hapus"' + (n ? ' disabled title="Sudah dipakai transaksi"' : '') + '>' + ic('sampah', 'sm') + '</button></div></div>'; }).join('') : kosong('Belum ada kategori.')) + '</div>';
    }).join('');
  }

  /* ================= LOG ================= */
  function saringLog(list, st) {
    var q = (st.q || '').toLowerCase();
    return list.filter(function (l) { return (!st.ak || l.aksi === st.ak) && (!st.en || l.entitas === st.en) && (!q || (l.pengguna + ' ' + l.j + ' ' + l.a + ' ' + l.b + ' ' + l.ref).toLowerCase().indexOf(q) >= 0); });
  }
  function barisLog(l) {
    return '<div class="lr g-log"><div class="cl tab-num">' + esc(l.waktu) + '</div><div class="cl"><b class="t">' + esc(l.pengguna) + '</b></div><div class="cl"><span class="badge ' + l.aksi.toLowerCase() + '">' + esc(l.aksi) + '</span></div><div class="cl"><div class="t">' + esc(l.entitas) + '</div><div class="small mut t">' + esc(l.ref) + '</div></div>' +
      '<div class="cl"><div><b>' + esc(l.j) + '</b></div>' + (l.a ? '<div class="small minus" style="text-decoration:line-through">' + esc(l.a) + '</div>' : '') + (l.b ? '<div class="small plus">' + esc(l.b) + '</div>' : '') + '</div></div>';
  }
  R.daftar('log', {
    kerangka: 'tabel', cari: 'Cari pengguna atau perubahan…',
    muat: function () { return [['log.list', {}]]; },
    ubahCari: function (ctx) { isiLog(ctx); },
    render: function (ctx, d) {
      var l = d[0], st = ctx.st, hari = U.hariIni(), c = { TAMBAH: 0, UBAH: 0, HAPUS: 0 }, hi = 0;
      l.forEach(function (x) { c[x.aksi] = (c[x.aksi] || 0) + 1; if (x.waktu.slice(0, 10) === hari) hi++; });
      var kt = function (t, v, i, cl) { return '<div class="card"><div class="stat"><div><div class="k">' + t + '</div><div class="v" style="margin-top:6px">' + v + '</div></div><span class="bub ' + cl + '">' + ic(i) + '</span></div></div>'; };
      var ens = {}; l.forEach(function (x) { ens[x.entitas] = 1; });
      return '<div class="ph"><div><h1>Log Perubahan</h1><p>Jejak audit seluruh perubahan data (500 aktivitas terakhir)</p></div><button class="btn" id="elog">' + ic('unduh', 'sm') + 'Ekspor CSV</button></div>' +
        '<div class="cg c4 mb">' + kt('Aktivitas Hari Ini', hi, 'log', 'in') + kt('Penambahan', c.TAMBAH, 'tambah', 'in') + kt('Perubahan', c.UBAH, 'pensil', 'gold') + kt('Penghapusan', c.HAPUS, 'sampah', 'out') + '</div>' +
        '<div class="card flush"><div class="toolbar"><select class="sel" id="la"><option value="">Semua aksi</option>' + ['TAMBAH', 'UBAH', 'HAPUS'].map(function (a) { return '<option' + (st.ak === a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select><select class="sel" id="le"><option value="">Semua entitas</option>' + Object.keys(ens).sort().map(function (e) { return '<option' + (st.en === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select><input class="inp" id="lq" type="search" placeholder="Cari…" style="flex:1 1 180px" value="' + esc(st.q || '') + '"></div><div id="dl"></div></div>';
    },
    pasang: function (ctx, d) {
      var st = ctx.st, div = ctx.div; isiLog(ctx);
      div.querySelector('#la').onchange = function () { st.ak = this.value; isiLog(ctx); };
      div.querySelector('#le').onchange = function () { st.en = this.value; isiLog(ctx); };
      div.querySelector('#lq').oninput = debounce(function () { st.q = this.value; isiLog(ctx); }, 150);
      div.querySelector('#elog').onclick = function () {
        var cur = Data.ada('log.list', {}), rows = [['Waktu', 'Pengguna', 'Aksi', 'Entitas', 'Referensi', 'Perubahan', 'Sebelum', 'Sesudah']].concat(saringLog(cur ? cur.d : d[0], st).map(function (l) { return [l.waktu, l.pengguna, l.aksi, l.entitas, l.ref, l.j, l.a, l.b]; }));
        U.unduh('Log-' + U.hariIni() + '.csv', U.csv(rows), 'text/csv;charset=utf-8');
      };
    }
  });
  function isiLog(ctx) {
    var cur = Data.ada('log.list', {}); if (!cur || !ctx.div) return; var l = saringLog(cur.d, ctx.st);
    ctx.div.querySelector('#dl').innerHTML = '<div class="lst"><div class="lh g-log"><div>Waktu</div><div>Pengguna</div><div>Aksi</div><div>Entitas</div><div>Perubahan</div></div>' + (l.length ? l.map(barisLog).join('') : kosong('Belum ada aktivitas yang cocok.')) + '</div>';
  }
})();
