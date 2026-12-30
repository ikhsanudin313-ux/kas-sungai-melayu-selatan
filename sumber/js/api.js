/* api.js — klien REST + lapisan data (SWR, dedupe, batch per tik, epoch tulis, prefetch, sesi) */
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function ApiError(code, message) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; }
  ApiError.prototype = Object.create(Error.prototype);

  /* trx.all datang sebagai {k:[kolom], r:[[nilai]]} (lebih kecil); uraikan sekali di sini: tunggal, batch, dan _sesudah */
  function uraiTrx(d) {
    if (!d || !d.k || !d.r) return d;
    var k = d.k, n = k.length, out = new Array(d.r.length), i, j, o, a;
    for (i = 0; i < d.r.length; i++) { a = d.r[i]; o = {}; for (j = 0; j < n; j++) o[k[j]] = a[j]; out[i] = o; }
    return out;
  }
  function urai(res, req) {
    if (!res || !res.ok) return res;
    if (req.action === 'trx.all') res.data = uraiTrx(res.data);
    else if (req.action === 'batch' && res.data && req.payload && req.payload.calls) res.data.forEach(function (x, i) { var c = req.payload.calls[i]; if (x && x.ok && c && c.action === 'trx.all') x.data = uraiTrx(x.data); });
    if (res.sesudah && req.payload && req.payload._sesudah) res.sesudah.forEach(function (x, i) { var q = req.payload._sesudah[i]; if (x && x.ok && q && q[0] === 'trx.all') x.data = uraiTrx(x.data); });
    return res;
  }

  var BACA = { 'auth.boot': 1, 'trx.all': 1, 'user.list': 1, 'log.list': 1, 'bukti.get': 1, 'import.pindai': 1, 'rekap.get': 1 };
  /* tulis → data yang harus diambil ulang (sisanya tetap hangat) */
  var INVALID = {
    'trx.add': ['trx.all', 'log.list'], 'trx.update': ['trx.all', 'log.list', 'bukti.get'], 'trx.delete': ['trx.all', 'log.list', 'bukti.get'],
    'kategori.save': ['auth.boot', 'trx.all', 'log.list'], 'kategori.toggle': ['auth.boot', 'log.list'], 'kategori.hapus': ['auth.boot', 'log.list'],
    'user.save': ['user.list', 'log.list'], 'user.toggle': ['user.list', 'log.list'], 'user.resetpin': ['user.list', 'log.list'],
    'import.jalankan': ['trx.all', 'log.list'],
    'rekap.jamaah.tambah': ['rekap.get', 'log.list'], 'rekap.jamaah.hapus': ['rekap.get', 'log.list'], 'rekap.setoran.save': ['rekap.get', 'trx.all', 'log.list'], 'rekap.setoran.hapus': ['rekap.get', 'trx.all', 'log.list'], 'rekap.ov.save': ['rekap.get', 'log.list'], 'rekap.kolom.save': ['rekap.get', 'log.list'], 'rekap.kolom.hapus': ['rekap.get', 'log.list'], 'bukti.upload': [], 'laporan.email': [], 'me.ganti_pin': ['log.list'], 'profil.save': ['auth.boot', 'log.list']
  };

  var Muat = {
    n: 0, t: null,
    mulai: function () { this.n++; var b = document.getElementById('bar'); if (!b) return; b.className = 'on'; b.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '70%'; }, 400); },
    selesai: function () { this.n = Math.max(0, this.n - 1); var b = document.getElementById('bar'); if (!b || this.n) return; b.style.width = '100%'; var s = this; setTimeout(function () { if (!s.n) { b.className = ''; b.style.width = '0'; } }, 250); }
  };

  var Sesi = {
    uid: '', token: '',
    init: function () { try { this.token = localStorage.getItem('kas_token') || ''; this.uid = localStorage.getItem('kas_uid') || ''; } catch (e) { } API.token = this.token; },
    simpanToken: function (t) { this.token = t; API.token = t; try { localStorage.setItem('kas_token', t); } catch (e) { } },
    simpan: function (token, me) { this.uid = me.id; this.simpanToken(token); try { localStorage.setItem('kas_uid', me.id); } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    simpanBoot: function (b) { try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
    hapus: function () {
      Data.hapusSemua();
      try { sessionStorage.removeItem('boot_' + this.uid); localStorage.removeItem('kas_token'); localStorage.removeItem('kas_uid'); } catch (e) { }
      this.token = ''; this.uid = ''; API.token = '';
    },
    berakhir: function (msg) { if (window.App) window.App.sesiBerakhir(msg); }
  };

  var API = {
    token: '', putus: false, lastMs: 0,
    cfgOk: function () { var u = CFG.GAS_URL || ''; return /^https?:\/\//.test(u) && !/GANTI|XXXX/.test(u); },
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
        if (res.ms != null) self.lastMs = res.ms;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message);
        }
        if (!BACA[action] && action !== 'batch' && action !== 'auth.login') Data.setelahTulis(action, o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      if (!this.cfgOk()) { clearTimeout(batas); return Promise.reject(new ApiError('KONFIG', 'Konfigurasi belum lengkap: isi alamat server di js/config.js.')); }
      return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return urai(JSON.parse(t), req); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : (err && err.message && !/fetch/i.test(err.message) ? err.message : 'Tidak dapat terhubung ke server.'));
        });
    },
    hangatkan: function () {
      try { var t = +sessionStorage.getItem('warm') || 0; if (Date.now() - t < 240000 || !this.cfgOk()) return; sessionStorage.setItem('warm', Date.now()); fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ada: function (a, p) { return this.c[this.kunci(a, p)]; },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p || {}, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && window.Router) window.Router.segarkanDiam();
        if (a === 'auth.boot' && window.App) window.App.terapkanBoot(d);
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    /* Setelah TULIS: hanya data terkait ditandai wajib-baru; hasil _sesudah langsung mengisi cache (0 panggilan tambahan) */
    setelahTulis: function (action, minta, hasil) {
      this.epoch++;
      var inv = INVALID[action] || null, c = this.c, self = this;
      Object.keys(c).forEach(function (k) { if (!inv || inv.indexOf(k.split('|')[0]) >= 0) { c[k].basi = true; c[k].tulis = true; } });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
          if (q[0] === 'auth.boot' && window.App) window.App.terapkanBoot(r.data);
        }
      });
      this.simpanSesi();
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; this.dipakai = {}; },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () {
      try { var o = {}; Object.keys(Data.c).filter(function (k) { return k.indexOf('bukti.get') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 12).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
    }, 1000),
    pulihkanSesi: function () {
      try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); } catch (e) { }
    }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  window.API = API; window.Data = Data; window.Sesi = Sesi; window.Muat = Muat; window.Q = Q; window.T = T; window.ApiError = ApiError; window.hashData = hashData; window.debounce = debounce;
})();
