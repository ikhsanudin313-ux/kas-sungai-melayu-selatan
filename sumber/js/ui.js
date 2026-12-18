/* ui.js — pembantu tampilan: escape, format, toast, modal, grafik SVG, hitungan keuangan */
(function () {
  'use strict';
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLNS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var U = {};

  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.rp = function (n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  U.angka = function (n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  U.rpS = function (n) {
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + 'Rp ' + (a / 1e9).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' M';
    if (a >= 1e6) return s + 'Rp ' + (a / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' Jt';
    if (a >= 1e3) return s + 'Rp ' + (a / 1e3).toFixed(0) + ' Rb';
    return s + 'Rp ' + Math.round(a);
  };
  U.hariIni = function () { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); };
  U.jam = function (t) { var d = new Date((t || Date.now()) + 7 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); };
  U.tgl = function (s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return p.length < 3 ? s : (+p[2]) + ' ' + BLNS[+p[1] - 1] + ' ' + p[0]; };
  U.tglPanjang = function (s) { var p = s.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); return HARI[d.getUTCDay()] + ', ' + (+p[2]) + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; };
  U.bulanNama = function (ym) { var p = ym.split('-'); return BLN[+p[1] - 1] + ' ' + p[0]; };
  U.bulanS = function (ym) { return BLNS[+ym.slice(5, 7) - 1]; };
  U.geserBulan = function (ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); };
  U.awalBulan = function () { return U.hariIni().slice(0, 7) + '-01'; };
  U.inisial = function (n) { var p = String(n).trim().split(/\s+/); return ((p[0] || '')[0] || '?').toUpperCase() + ((p[1] || '')[0] || '').toUpperCase(); };
  U.roleNama = { pengurus: 'Pengurus', ku: 'KU Kelompok', masjid: 'Pengurus Masjid' };
  U.salin = function (t) { try { navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };

  /* ---------- toast ---------- */
  U.toast = function (msg, tipe) {
    var w = document.getElementById('toasts'); if (!w) return;
    var t = document.createElement('div'); t.className = 'toast ' + (tipe || ''); t.setAttribute('role', 'status');
    t.innerHTML = ic(tipe === 'err' ? 'info' : 'centang') + '<span>' + U.esc(msg) + '</span>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 300); }, tipe === 'err' ? 5000 : 2600);
  };

  /* ---------- modal ---------- */
  U.modal = function (o) {
    var mo = document.createElement('div'); mo.className = 'mo';
    mo.innerHTML = '<div class="md" role="dialog" aria-modal="true"' + (o.lebar ? ' style="width:min(100%,' + o.lebar + 'px)"' : '') + '><div class="mh"><h3>' + U.esc(o.judul) + '</h3><button class="iconbtn" data-x aria-label="Tutup">' + ic('tutup') + '</button></div><div class="mb2">' + o.isi + '</div>' + (o.tombol ? '<div class="mf">' + o.tombol + '</div>' : '') + '</div>';
    document.body.appendChild(mo);
    var tutup = function () { mo.remove(); document.removeEventListener('keydown', esc); if (o.saatTutup) o.saatTutup(); };
    var esc = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc);
    mo.addEventListener('mousedown', function (e) { if (e.target === mo) tutup(); });
    mo.querySelector('[data-x]').onclick = tutup;
    mo.tutup = tutup;
    var f = mo.querySelector('input:not([type=hidden]),select,textarea'); if (f && !o.tanpaFokus) setTimeout(function () { try { f.focus(); } catch (e) { } }, 30);
    return mo;
  };
  U.konfirmasi = function (judul, pesan, label, bahaya) {
    return new Promise(function (ok) {
      var mo = U.modal({ judul: judul, isi: '<p style="margin:0">' + pesan + '</p>', tanpaFokus: true, tombol: '<button class="btn" data-n>Batal</button><button class="btn ' + (bahaya ? 'danger' : 'pri') + '" data-y>' + U.esc(label || 'Ya') + '</button>', saatTutup: function () { ok(false); } });
      mo.querySelector('[data-n]').onclick = function () { mo.tutup(); };
      mo.querySelector('[data-y]').onclick = function () { mo.querySelector('.mh [data-x]').onclick = null; mo.remove(); ok(true); };
    });
  };
  U.sibuk = function (btn, on) { if (!btn) return; btn.disabled = !!on; btn.classList.toggle('busy', !!on); };

  /* ---------- hitungan keuangan ---------- */
  U.masuk = function (t) { return t.jenis !== 'Pengeluaran'; };
  var memoW = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  U.urut = function (arr) {      // terbaru dulu; di-memo per larik data
    var m = memoW && memoW.get(arr); if (m) return m;
    var r = arr.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : (a.id < b.id ? 1 : -1); });
    if (memoW) memoW.set(arr, r); return r;
  };
  U.agg = function (list) {
    var o = { masuk: 0, keluar: 0, infaq: 0, pemasukan: 0, n: list.length };
    list.forEach(function (t) { var v = t.nominal; if (t.jenis === 'Pengeluaran') o.keluar += v; else { o.masuk += v; if (t.jenis === 'Infaq') o.infaq += v; else o.pemasukan += v; } });
    o.net = o.masuk - o.keluar; return o;
  };
  U.saldoSebelum = function (arr, tgl) { var s = 0; arr.forEach(function (t) { if (t.tanggal < tgl) s += U.masuk(t) ? t.nominal : -t.nominal; }); return s; };
  U.antara = function (arr, a, b) { return arr.filter(function (t) { return t.tanggal >= a && t.tanggal <= b; }); };
  U.badge = function (j) { return '<span class="badge ' + j.toLowerCase() + '">' + U.esc(j) + '</span>'; };
  U.nom = function (t) { return '<span class="tab-num ' + (U.masuk(t) ? 'plus' : 'minus') + '">' + (U.masuk(t) ? '+ ' : '- ') + U.rp(t.nominal) + '</span>'; };

  /* ---------- grafik SVG ---------- */
  function nice(max) { if (max <= 0) return 1; var e = Math.pow(10, Math.floor(Math.log10(max))), f = max / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; }
  function smooth(pts) {
    if (pts.length < 2) return pts.length ? 'M' + pts[0][0] + ',' + pts[0][1] : '';
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6; d += 'C' + c1x.toFixed(1) + ',' + Math.max(0, c1y).toFixed(1) + ' ' + c2x.toFixed(1) + ',' + Math.max(0, c2y).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1); }
    return d;
  }
  U.garis = function (labels, series, o) {
    o = o || {}; var W = 640, H = o.h || 280, L = 56, R = 16, T = 14, B = 30, iw = W - L - R, ih = H - T - B;
    var max = nice(Math.max.apply(null, [1].concat.apply([], series.map(function (s) { return s.v; })))), n = labels.length;
    var x = function (i) { return L + (n === 1 ? iw / 2 : i * iw / (n - 1)); }, y = function (v) { return T + ih - v / max * ih; };
    var g = '', i;
    for (i = 0; i <= 4; i++) { var v = max * i / 4, yy = y(v); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--line)" stroke-dasharray="3 4"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + (v === 0 ? '0' : U.rpS(v).replace('Rp ', '')) + '</text>'; }
    var step = Math.ceil(n / 7);
    labels.forEach(function (l, i) { if (i % step === 0 || i === n - 1) g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + U.esc(l) + '</text>'; });
    series.forEach(function (s, k) {
      var pts = s.v.map(function (v, i) { return [x(i), y(v)]; }), d = smooth(pts);
      g += '<defs><linearGradient id="gr' + (o.id || 'x') + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.c + '" stop-opacity=".22"/><stop offset="1" stop-color="' + s.c + '" stop-opacity="0"/></linearGradient></defs>';
      if (pts.length > 1) g += '<path d="' + d + 'L' + pts[pts.length - 1][0] + ',' + (T + ih) + 'L' + pts[0][0] + ',' + (T + ih) + 'Z" fill="url(#gr' + (o.id || 'x') + k + ')"/>';
      g += '<path d="' + d + '" fill="none" stroke="' + s.c + '" stroke-width="2.5" stroke-linecap="round"/>';
      if (n <= 14) pts.forEach(function (p, i) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--surf)" stroke="' + s.c + '" stroke-width="2"><title>' + U.esc(s.n + ' · ' + labels[i] + ': ' + U.rp(s.v[i])) + '</title></circle>'; });
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(o.label || 'Grafik garis') + '">' + g + '</svg>';
  };
  U.batang = function (labels, vals, o) {
    o = o || {}; var W = 640, H = o.h || 260, L = 56, R = 12, T = 12, B = 30, iw = W - L - R, ih = H - T - B, n = labels.length, max = nice(Math.max.apply(null, [1].concat(vals)));
    var g = '', i, bw = Math.min(46, iw / n * .55);
    for (i = 0; i <= 4; i++) { var v = max * i / 4, yy = T + ih - v / max * ih; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--line)"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + (v === 0 ? '0' : U.rpS(v).replace('Rp ', '')) + '</text>'; }
    vals.forEach(function (v, i) { var cx = L + iw / n * (i + .5), h = v / max * ih; g += '<rect x="' + (cx - bw / 2) + '" y="' + (T + ih - h) + '" width="' + bw + '" height="' + Math.max(h, 0) + '" rx="8" fill="' + (o.c || '#2563eb') + '"><title>' + U.esc(labels[i] + ': ' + U.rp(v)) + '</title></rect><text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + U.esc(labels[i]) + '</text>'; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(o.label || 'Grafik batang') + '">' + g + '</svg>';
  };
  U.donat = function (parts, tengah, sub) {
    var tot = parts.reduce(function (a, p) { return a + p.v; }, 0), S = 220, c = S / 2, r = 86, sw = 30, circ = 2 * Math.PI * r, off = 0, g = '';
    if (!tot) g = '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="var(--surf3)" stroke-width="' + sw + '"/>';
    parts.forEach(function (p) { if (!p.v) return; var len = p.v / tot * circ; g += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + p.c + '" stroke-width="' + sw + '" stroke-dasharray="' + len + ' ' + (circ - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + c + ' ' + c + ')"><title>' + U.esc(p.n + ': ' + U.rp(p.v)) + '</title></circle>'; off += len; });
    g += '<text x="' + c + '" y="' + (c - 6) + '" text-anchor="middle" style="font-size:12px">' + U.esc(sub || 'Total') + '</text><text x="' + c + '" y="' + (c + 20) + '" text-anchor="middle" style="font-size:22px;font-weight:700;fill:var(--ink);font-family:var(--fh)">' + U.esc(tengah) + '</text>';
    return '<svg viewBox="0 0 ' + S + ' ' + S + '" width="220" height="220" role="img" aria-label="Grafik donat">' + g + '</svg>';
  };

  /* ---------- unduh ---------- */
  U.unduh = function (nama, isi, mime) {
    var b = new Blob([isi], { type: mime }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.selXls = function (v) {      // anti formula injection untuk Excel
    v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return U.esc(v);
  };
  U.csv = function (rows) {
    return '﻿' + rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
  };
  /* kompres gambar: JPEG ≤1280px */
  U.kompres = function (file, maks, mutu) {
    return new Promise(function (ok, gagal) {
      if (!/^image\//.test(file.type)) return gagal(new Error('Berkas harus berupa gambar (JPG/PNG).'));
      if (file.size > 12 * 1024 * 1024) return gagal(new Error('Gambar terlalu besar (maks 12 MB).'));
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, (maks || 1280) / Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', mutu || .8));
      };
      im.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      im.src = url;
    });
  };
  window.U = U;
})();
