/* app.js — kerangka aplikasi: login, boot, router instan, menu, tema */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc;
  var MENU = {
    'dashboard': ['Dashboard', 'dashboard'], 'input': ['Input Transaksi', 'input'], 'transaksi': ['Daftar Transaksi', 'transaksi'],
    'laporan-harian': ['Laporan Harian', 'laporan-harian'], 'laporan-bulanan': ['Laporan Bulanan', 'laporan-bulanan'], 'statistik': ['Statistik', 'statistik'],
    'impor': ['Impor Data', 'tabel'], 'rekap': ['Rekap Sambung', 'dompet'], 'pengguna': ['Kelola Pengguna', 'pengguna'], 'kategori': ['Kategori', 'kategori'], 'log': ['Log', 'log']
  };
  var S = { me: null, menu: [], kategori: [], profil: {}, hash: 0, namaApp: 'Kas Sungai Melayu Selatan' };
  window.S = S;
  var root = document.getElementById('root');

  /* ---------- Router instan ---------- */
  var Router = {
    seq: 0, halaman: {}, st: {}, cur: null, _t: null,
    daftar: function (id, def) { this.halaman[id] = def; },
    parse: function () {
      var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), path = i < 0 ? h : h.slice(0, i), q = {};
      if (i >= 0) h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
      return { id: path || 'dashboard', q: q };
    },
    nav: function (h) { if (location.hash === h) Router.tampil(true); else location.hash = h; },
    skeleton: function (tipe) {
      var b = function (h, w) { return '<div class="skel" style="height:' + h + 'px;' + (w ? 'width:' + w : '') + '"></div>'; };
      if (tipe === 'dash') return '<div class="hal">' + b(150) + '<div class="cg c3" style="margin:20px 0">' + b(110) + b(110) + b(110) + '</div><div class="cg c21">' + b(300) + b(300) + '</div></div>';
      return '<div class="hal">' + b(36, '260px') + '<div style="height:18px"></div>' + b(60) + '<div style="height:14px"></div>' + b(360) + '</div>';
    },
    tampil: function (diam) {
      var p = this.parse();
      if (!S.me) return;
      if (S.menu.indexOf(p.id) < 0) { location.replace('#/' + (S.menu[0] || 'dashboard')); return; }
      var page = this.halaman[p.id]; if (!page) return;
      var seq = ++this.seq, st = this.st[p.id] = this.st[p.id] || {}, isi = document.getElementById('isi');
      var ctx = { id: p.id, q: p.q, st: st, seq: seq, basi: function () { return Router.seq !== seq; } };
      this.cur = { page: page, ctx: ctx };
      if (!diam) { App.tandai(p.id); document.title = MENU[p.id][0] + ' — Kas Sungai Melayu Selatan'; App.tutupMenu(); var s = $('#cari'); if (s) { s.value = st.q || ''; s.placeholder = page.cari || 'Cari transaksi atau keterangan…'; } }
      var skelT = !diam ? setTimeout(function () { if (!ctx.basi() && isi) isi.innerHTML = Router.skeleton(page.kerangka); }, 90) : null;
      var daftar = page.muat ? page.muat(p.q, st) : [];
      Promise.all(daftar.map(function (x) { return Q(x[0], x[1]); })).then(function (hasil) {
        clearTimeout(skelT); if (ctx.basi()) return;
        var y = window.scrollY, div = document.createElement('div');
        div.className = 'hal'; if (diam) div.style.animation = 'none';
        div.innerHTML = page.render(ctx, hasil); ctx.div = div;
        isi.replaceChildren(div);
        if (page.pasang) page.pasang(ctx, hasil);
        window.scrollTo(0, diam ? y : 0);
      }).catch(function (er) {
        clearTimeout(skelT); if (ctx.basi()) return;
        isi.innerHTML = '<div class="hal"><div class="card empty">' + ic('kosong') + '<h3>Data belum bisa dimuat</h3><p>' + esc(er.message) + '</p><button class="btn pri" id="ulang">Coba lagi</button></div></div>';
        $('#ulang').onclick = function () { Router.tampil(); };
      });
    },
    segarkanDiam: debounce(function () { var c = Router.cur; if (c && !c.page.statis && !document.querySelector('.mo')) Router.tampil(true); }, 120),
    muatUlang: function () { Router.tampil(true); }
  };
  window.Router = Router;
  window.addEventListener('hashchange', function () { Router.tampil(); });

  /* ---------- App ---------- */
  var App = {
    kunciBoot: function () { return Data.kunci('auth.boot', {}); },
    terapkanBoot: function (b) {
      if (!b || !b.me) return;
      var h = hashData(b); if (h === S.hash && S.me) return;
      var menuLama = S.menu.join(), kat = hashData(b.kategori) + hashData(b.profil), katLama = S.katHash;
      S.me = b.me; S.menu = b.menu || []; S.kategori = b.kategori || []; S.profil = b.profil || {}; S.hash = h; S.katHash = kat; S.namaApp = b.nama_app || S.namaApp;
      Sesi.simpanBoot(b);
      if (document.getElementById('side')) { if (menuLama !== S.menu.join()) App.gambarNav(); if (katLama !== kat && katLama !== undefined) Router.segarkanDiam(); }
    },
    sesiBerakhir: function (msg) {
      if (!S.me && !Sesi.token) return;
      Sesi.hapus(); S.me = null; S.hash = 0; Router.st = {}; App.login(msg || 'Sesi berakhir. Silakan masuk lagi.');
    },
    tandai: function (id) {
      U.$$('.nav a,.bn a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-m') === id); });
    },
    tutupMenu: function () { var s = $('#side'); if (s) { s.classList.remove('buka'); $('#scrim').classList.remove('buka'); } },
    gambarNav: function () {
      var n = $('#nav'); if (!n) return;
      n.innerHTML = S.menu.map(function (id) { return '<a href="#/' + id + '" data-m="' + id + '">' + ic(MENU[id][1]) + '<span>' + MENU[id][0] + '</span></a>'; }).join('');
      var bn = $('#bn'), has = function (m) { return S.menu.indexOf(m) >= 0; };
      var tengah = has('input') ? ['input', 'tambah', 'Input'] : ['statistik', 'statistik', 'Statistik'];
      bn.innerHTML = '<a href="#/dashboard" data-m="dashboard">' + ic('dashboard') + 'Beranda</a><a href="#/transaksi" data-m="transaksi">' + ic('transaksi') + 'Transaksi</a>' +
        '<a href="#/' + tengah[0] + '" data-m="' + tengah[0] + '" class="' + (has('input') ? 'fab' : '') + '" aria-label="' + tengah[2] + '">' + ic(tengah[1], has('input') ? 'lg' : '') + (has('input') ? '' : tengah[2]) + '</a>' +
        '<a href="#/laporan-harian" data-m="laporan-harian">' + ic('laporan-harian') + 'Laporan</a><button id="bnMenu">' + ic('menu') + 'Menu</button>';
      $('#bnMenu').onclick = function () { $('#side').classList.add('buka'); $('#scrim').classList.add('buka'); };
      var r = Router.parse(); App.tandai(r.id);
    },
    shell: function () {
      var m = S.me;
      root.innerHTML = '<div class="app"><aside class="side" id="side"><div class="brand"><div class="lg">' + ic('masjid', 'lg') + '</div><div><b>' + esc(S.namaApp) + '</b><small>Buku Kas Masjid &amp; Komunitas</small></div></div>' +
        '<nav class="nav" id="nav" aria-label="Menu utama"></nav><button class="out" id="keluar">' + ic('keluar') + '<span>Logout</span></button></aside><div class="scrim" id="scrim"></div>' +
        '<div class="main"><header class="top"><button class="iconbtn menu" id="mbtn" aria-label="Menu">' + ic('menu') + '</button><div class="search">' + ic('cari') + '<input id="cari" class="inp" type="search" placeholder="Cari transaksi atau keterangan…" autocomplete="off"></div><div class="sp"></div>' +
        '<button class="iconbtn" id="tema" aria-label="Ganti tema">' + ic('bulan') + '</button><button class="user" id="userb"><span class="tx"><b>' + esc(m.nama) + '</b><span class="role ' + m.role + '">' + U.roleNama[m.role] + '</span></span><span class="av">' + esc(U.inisial(m.nama)) + '</span></button></header>' +
        '<main id="isi" tabindex="-1"></main></div></div><nav class="bn" id="bn" aria-label="Navigasi bawah"></nav>';
      App.gambarNav(); App.tema(null);
      $('#mbtn').onclick = function () { $('#side').classList.add('buka'); $('#scrim').classList.add('buka'); };
      $('#scrim').onclick = App.tutupMenu;
      $('#keluar').onclick = function () { App.keluar(); };
      $('#tema').onclick = function () { App.tema(document.documentElement.getAttribute('data-tema') === 'gelap' ? 'terang' : 'gelap'); };
      $('#userb').onclick = function (e) { e.stopPropagation(); App.menuUser(); };
      var cari = $('#cari');
      cari.addEventListener('input', debounce(function () { App.cari(cari.value); }, 160));
      cari.addEventListener('keydown', function (e) { if (e.key === 'Enter') App.cari(cari.value, true); });
      /* prefetch niat: kursor/jari mendekati menu → ambil data halaman itu */
      var niat = {};
      ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
        document.addEventListener(ev, function (e) {
          var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
          var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], pg = Router.halaman[id];
          if (!pg || !pg.muat || Date.now() - (niat[id] || 0) < 30000) return;
          niat[id] = Date.now(); Data.prefetch(pg.muat({}, {}), true);
        }, { passive: true });
      });
      document.addEventListener('click', function () { var p = $('.pop'); if (p) p.remove(); });
    },
    cari: function (v, enter) {
      var c = Router.cur; if (!c) return;
      if (c.page.cari && c.page.ubahCari) { c.ctx.st.q = v; c.page.ubahCari(c.ctx); }
      else if (enter && v.trim()) { Router.st.transaksi = Router.st.transaksi || {}; Router.st.transaksi.q = v.trim(); Router.st.transaksi.hal = 1; Router.nav('#/transaksi'); }
    },
    tema: function (t) {
      if (t) { try { localStorage.setItem('kas_tema', t); } catch (e) { } }
      else { try { t = localStorage.getItem('kas_tema') || 'terang'; } catch (e) { t = 'terang'; } }
      document.documentElement.setAttribute('data-tema', t);
      var b = $('#tema'); if (b) b.innerHTML = ic(t === 'gelap' ? 'matahari' : 'bulan');
    },
    menuUser: function () {
      var lama = $('.pop'); if (lama) { lama.remove(); return; }
      var p = document.createElement('div'); p.className = 'pop'; p.onclick = function (e) { e.stopPropagation(); };
      p.innerHTML = '<button data-a="pin">' + ic('kunci') + 'Ganti PIN</button><button data-a="tema">' + ic('bulan') + 'Ganti tema</button><button data-a="segar">' + ic('segarkan') + 'Segarkan data</button>' + (window.PWA && PWA.bisa() ? '<button data-a="pasang">' + ic('unduh') + 'Pasang di HP</button>' : '') + '<button data-a="keluar">' + ic('keluar') + 'Keluar</button>';
      document.body.appendChild(p);
      p.onclick = function (e) {
        var a = e.target.closest('button'); if (!a) return; p.remove();
        var k = a.getAttribute('data-a');
        if (k === 'pin') App.gantiPin(); else if (k === 'tema') $('#tema').click(); else if (k === 'keluar') App.keluar(); else if (k === 'pasang') PWA.pasang();
        else if (k === 'segar') { Data.hapusSemua(); Router.tampil(true); Q('auth.boot', {}, { paksa: true }); U.toast('Data disegarkan'); }
      };
    },
    gantiPin: function () {
      var mo = U.modal({ judul: 'Ganti PIN', isi: '<form id="fpin" autocomplete="off"><div class="fld"><label class="lb">PIN lama</label><input class="inp" type="password" name="lama" inputmode="numeric" maxlength="6" required></div><div class="fld"><label class="lb">PIN baru (6 digit angka)</label><input class="inp" type="password" name="baru" inputmode="numeric" maxlength="6" pattern="\\d{6}" required></div><div class="fld"><label class="lb">Ulangi PIN baru</label><input class="inp" type="password" name="ulang" inputmode="numeric" maxlength="6" required></div><p class="emsg" id="epin" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
      mo.querySelector('[data-n]').onclick = mo.tutup;
      var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
      var kirim = function () {
        var e = mo.querySelector('#epin'), lama = f.lama.value, baru = f.baru.value;
        if (!/^\d{6}$/.test(baru)) { e.hidden = false; e.textContent = 'PIN baru harus 6 digit angka.'; return; }
        if (baru !== f.ulang.value) { e.hidden = false; e.textContent = 'Pengulangan PIN baru tidak sama.'; return; }
        U.sibuk(y, true);
        T('me.ganti_pin', { lama: lama, baru: baru }).then(function (r) { Sesi.simpanToken(r.token); mo.tutup(); U.toast('PIN berhasil diganti', 'ok'); }, function (er) { U.sibuk(y, false); e.hidden = false; e.textContent = er.message; });
      };
      y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
    },
    keluar: function () { Sesi.hapus(); S.me = null; S.hash = 0; Router.st = {}; location.hash = ''; App.login(); },

    /* ---------- login ---------- */
    login: function (pesan) {
      document.title = 'Masuk — Kas Sungai Melayu Selatan';
      root.innerHTML = '<div class="login"><div class="login-card"><div class="login-logo">' + ic('masjid') + '</div><h1>Kas Sungai Melayu Selatan</h1><p class="sub">Buku Kas Masjid &amp; Komunitas</p><hr>' +
        '<h2>Masuk</h2><p class="lead">Silakan masuk untuk mengelola catatan kas.</p>' +
        (API.cfgOk() ? '' : '<div class="toast err" style="margin-bottom:14px">' + ic('info') + '<span>Konfigurasi belum lengkap: isi alamat server di <b>js/config.js</b>.</span></div>') +
        '<form id="flogin" autocomplete="on" novalidate><div class="fld"><label class="lb" for="lu">Username</label><div class="ig">' + ic('user') + '<input class="inp" id="lu" name="username" placeholder="Masukkan username" autocomplete="username" autocapitalize="none" spellcheck="false" required></div></div>' +
        '<div class="fld"><label class="lb" for="lp">PIN</label><div class="ig">' + ic('gembok') + '<input class="inp" id="lp" name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="Masukkan PIN" autocomplete="current-password" required><button type="button" class="eye" id="mata" aria-label="Tampilkan PIN">' + ic('mata') + '</button></div><p class="emsg" id="lerr" role="alert"' + (pesan ? '' : ' hidden') + '>' + esc(pesan || '') + '</p></div>' +
        '<button class="btn pri blk" id="lbtn" type="submit">Masuk ' + ic('kanan') + '</button></form><p style="text-align:center;margin:18px 0 0;color:var(--ink2)">Lupa PIN? <a href="#" id="lupa">Hubungi Pengurus</a></p></div></div><div id="toasts"></div><div id="bar"></div>';
      App.tema(null); if (window.PWA) PWA.tombolLogin();
      var f = $('#flogin'), eb = $('#lerr');
      $('#mata').onclick = function () { var i = f.pin, s = i.type === 'password'; i.type = s ? 'text' : 'password'; this.innerHTML = ic(s ? 'mata-coret' : 'mata'); };
      $('#lupa').onclick = function (e) { e.preventDefault(); U.modal({ judul: 'Lupa PIN?', isi: '<p style="margin:0">PIN tidak dapat dilihat kembali. Hubungi <b>Pengurus</b> (admin) agar membuat PIN baru lewat menu <b>Kelola Pengguna → Reset PIN</b>.</p>' }); };
      f.onsubmit = function (e) {
        e.preventDefault(); eb.hidden = true;
        var u = f.username.value.trim(), p = f.pin.value;
        if (!u || !p) { eb.hidden = false; eb.textContent = 'Username dan PIN wajib diisi.'; return; }
        var btn = $('#lbtn'); U.sibuk(btn, true);
        App.masuk(u, p).then(function () { }, function (er) { U.sibuk(btn, false); eb.hidden = false; eb.textContent = er.message; f.pin.value = ''; f.pin.focus(); });
      };
      var u0 = $('#lu'); if (u0) u0.focus();
    },
    masuk: function (u, p) {
      Data.hapusSemua();
      return T('auth.login', { username: u, pin: p }, { lengkap: true, sesudah: [['auth.boot', {}], ['trx.all', {}]] }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var sd = res.sesudah || [], mint = [['auth.boot', {}], ['trx.all', {}]];
        sd.forEach(function (r, i) { if (r && r.ok) Data.c[Data.kunci(mint[i][0], mint[i][1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
        var boot = sd[0] && sd[0].ok ? sd[0].data : null;
        if (!boot) return Q('auth.boot', {}, { paksa: true }).then(function (b) { App.masukKeShell(b); });
        App.masukKeShell(boot);
      });
    },
    masukKeShell: function (boot) {
      S.hash = 0; App.terapkanBoot(boot);
      if (!location.hash || location.hash === '#') location.hash = '#/dashboard';
      App.shell(); root.insertAdjacentHTML('beforeend', '<div id="toasts"></div><div id="bar"></div>');
      Router.tampil(); App.prefetchAwal();
    },
    prefetchAwal: function () {
      var d = [['trx.all', {}]]; if (S.me.role === 'pengurus') d.push(['user.list', {}], ['log.list', {}]);
      Data.prefetch(d); API.hangatkan();
    },

    /* ---------- mulai ---------- */
    mulai: function () {
      if (App._mulai) return; App._mulai = true;
      Sesi.init(); App.tema(null);
      root.insertAdjacentHTML('afterend', '<div id="toasts"></div><div id="bar"></div>');
      if (!Sesi.token) return App.login();
      var boot = Sesi.bootTersimpan();
      if (boot) {                                   // F5 tanpa menunggu server
        Data.pulihkanSesi(); S.hash = 0; App.terapkanBoot(boot); App.shell(); Router.tampil(); App.prefetchAwal();
        Q('auth.boot', {}, { ttl: 0 }).catch(function () { });
      } else {
        root.innerHTML = '<div class="login"><div class="login-card" style="text-align:center"><div class="login-logo">' + ic('masjid') + '</div><p class="sub" style="margin:0">Memuat…</p></div></div>';
        Q('auth.boot', {}, { paksa: true }).then(function (b) { App.masukKeShell(b); }, function (er) { if (er.code !== 'AUTH_REQUIRED') App.login(er.message); });
      }
    }
  };
  window.App = App;
  if ('serviceWorker' in navigator && location.protocol === 'https:') { /* sw opsional: tidak dipakai agar pembaruan selalu langsung */ }
})();
