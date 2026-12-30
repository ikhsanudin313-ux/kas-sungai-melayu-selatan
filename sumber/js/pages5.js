/* pages5.js — Rekap Sambung: infaq per jamaah dibagi ke pos-pos (persen diatur Pengurus, bisa ditimpa manual per baris) */
(function () {
  'use strict';
  var $ = U.$, esc = U.esc, R = Router;
  var edit = function () { return S.me && (S.me.role === 'pengurus' || S.me.role === 'ku'); };
  var admin = function () { return S.me && S.me.role === 'pengurus'; };
  var bulanIni = function () { return U.hariIni().slice(0, 7); };
  var num = function (v) { return Math.round(Number(String(v).replace(/[^\d]/g, '')) || 0); };
  var rp = function (n) { return n ? U.angka(n) : '<span style="color:var(--ink3,#94a3b8)">0</span>'; };

  /* nilai satu baris: [ir, jatah, kolom…]. Kunci ov menimpa hitungan otomatis */
  function hitung(b, d) {
    var irK = d.kolom.filter(function (k) { return k.tipe === 'ir'; })[0], irP = irK ? irK.persen : 0, ov = b.ov || {}, v = {}, man = {};
    v.ir = ov.ir != null ? (man.ir = 1, ov.ir) : Math.round(b.infaq * irP / 100);
    v.jatah = ov.jatah != null ? (man.jatah = 1, ov.jatah) : Math.max(0, b.infaq - v.ir);
    var dasar = d.dasar === 'infaq' ? b.infaq : v.jatah;
    d.kolom.forEach(function (k) { if (k.tipe !== 'persen' || !k.aktif) return; v[k.id] = ov[k.id] != null ? (man[k.id] = 1, ov[k.id]) : Math.round(dasar * k.persen / 100); });
    return { v: v, man: man };
  }
  var aktif = function (d) { return d.kolom.filter(function (k) { return k.tipe === 'persen' && k.aktif; }); };

  function tabel(d, st) {
    var ks = aktif(d), ed = edit(), tot = { infaq: 0, ir: 0, jatah: 0 };
    ks.forEach(function (k) { tot[k.id] = 0; });
    var irK = d.kolom.filter(function (k) { return k.tipe === 'ir'; })[0];
    var q = (st.q || '').toLowerCase();
    var baris = d.baris.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); });
    var rows = baris.map(function (b, i) {
      var h = hitung(b, d); tot.infaq += b.infaq; tot.ir += h.v.ir; tot.jatah += h.v.jatah; ks.forEach(function (k) { tot[k.id] += h.v[k.id]; });
      if (q && b.nama.toLowerCase().indexOf(q) < 0) return '';
      var c = function (id) { return '<td class="n' + (h.man[id] ? ' mn' : '') + '">' + rp(h.v[id]) + '</td>'; };
      return '<tr data-id="' + b.id + '"><td class="no">' + (i + 1) + '</td><td class="nm">' + esc(b.nama) + (b.catatan ? '<div class="small" style="font-weight:400;color:var(--ink2)">' + esc(b.catatan) + '</div>' : '') + '</td><td class="n"><b>' + (b.infaq ? U.angka(b.infaq) : '0') + '</b></td>' + c('ir') + c('jatah') + ks.map(function (k) { return c(k.id); }).join('') +
        (ed ? '<td class="ak"><button class="iconbtn" data-e="' + b.id + '" aria-label="Ubah ' + esc(b.nama) + '">' + ic('pensil') + '</button><button class="iconbtn" data-h="' + b.id + '" aria-label="Hapus ' + esc(b.nama) + '">' + ic('sampah') + '</button></td>' : '') + '</tr>';
    }).join('');
    var kosong = '<tr><td colspan="' + (6 + ks.length) + '" style="text-align:center;padding:28px;color:var(--ink2)">Belum ada jamaah di bulan ini.' + (ed ? ' Klik <b>Tambah Jamaah</b> atau <b>Salin dari bulan lalu</b>.' : '') + '</td></tr>';
    var head = '<th class="no">No</th><th class="nm">Nama Jamaah</th><th class="n">Infaq</th><th class="n">' + esc(irK ? irK.nama.replace(/^5%/, (irK.persen) + '%') : '5% dari IR') + '</th><th class="n">Jatah</th>' + ks.map(function (k) { return '<th class="n">' + esc(k.nama) + '<span class="pc">' + k.persen + '%</span></th>'; }).join('') + (ed ? '<th></th>' : '');
    var foot = '<tr class="tt"><td></td><td class="nm">TOTAL (' + d.baris.length + ' jamaah)</td><td class="n">' + U.angka(tot.infaq) + '</td><td class="n">' + U.angka(tot.ir) + '</td><td class="n">' + U.angka(tot.jatah) + '</td>' + ks.map(function (k) { return '<td class="n">' + U.angka(tot[k.id]) + '</td>'; }).join('') + (ed ? '<td></td>' : '') + '</tr>';
    return { html: '<table class="rk"><thead><tr>' + head + '</tr></thead><tbody>' + (rows || kosong) + '</tbody><tfoot>' + (d.baris.length ? foot : '') + '</tfoot></table>', tot: tot };
  }

  function formBaris(d, b) {
    var ada = !!b, ks = aktif(d), irK = d.kolom.filter(function (k) { return k.tipe === 'ir'; })[0];
    var tmp = ada ? b : { infaq: 0, ov: {} }, h = hitung({ infaq: tmp.infaq, ov: {} }, d);
    var ov = (b && b.ov) || {};
    var campur = [['ir', irK ? irK.nama : '5% dari IR'], ['jatah', 'Jatah']].concat(ks.map(function (k) { return [k.id, k.nama]; }));
    var mo = U.modal({ judul: ada ? 'Ubah Jamaah' : 'Tambah Jamaah', lebar: 560, isi: '<form id="fr" autocomplete="off" novalidate>' +
      '<div class="fld"><label class="lb">Nama jamaah</label><input class="inp" name="nama" maxlength="80" value="' + esc(ada ? b.nama : '') + '" autofocus></div>' +
      '<div class="fld"><label class="lb">Infaq (Rp)</label><input class="inp" name="infaq" inputmode="numeric" value="' + (ada && b.infaq ? U.angka(b.infaq) : '') + '" placeholder="0"></div>' +
      '<div class="fld"><label class="lb">Catatan (opsional)</label><input class="inp" name="catatan" maxlength="200" value="' + esc(ada ? b.catatan : '') + '"></div>' +
      '<details' + (Object.keys(ov).length ? ' open' : '') + ' style="margin-top:6px"><summary class="small" style="cursor:pointer;font-weight:600">Ubah nilai manual per kolom (opsional)</summary><p class="small" style="color:var(--ink2);margin:8px 0">Kosongkan agar dihitung otomatis dari persen. Isi angka untuk menimpa.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      campur.map(function (c) { return '<div class="fld" style="margin:0"><label class="lb" style="font-size:12px">' + esc(c[1]) + '</label><input class="inp" data-ov="' + c[0] + '" inputmode="numeric" value="' + (ov[c[0]] != null ? U.angka(ov[c[0]]) : '') + '" placeholder="otomatis"></div>'; }).join('') + '</div></details>' +
      '<p class="emsg" id="er" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
    mo.querySelectorAll('input[name=infaq],input[data-ov]').forEach(function (i) { i.addEventListener('input', function () { var n = num(i.value); i.value = n ? U.angka(n) : ''; }); });
    var kirim = function () {
      var er = mo.querySelector('#er'); er.hidden = true;
      if (!f.nama.value.trim()) { er.textContent = 'Nama jamaah wajib diisi.'; er.hidden = false; return; }
      var o = {}; mo.querySelectorAll('input[data-ov]').forEach(function (i) { if (i.value.trim() !== '') o[i.getAttribute('data-ov')] = num(i.value); });
      var p = { periode: d.periode, nama: f.nama.value, infaq: num(f.infaq.value), catatan: f.catatan.value, ov: o }; if (ada) p.id = b.id;
      U.sibuk(y, true);
      T('rekap.row.save', p, { sesudah: [['rekap.get', { periode: d.periode }], ['trx.all', {}]] }).then(function () { mo.tutup(); U.toast(ada ? 'Tersimpan' : 'Jamaah ditambahkan', 'ok'); R.muatUlang(); }, function (e) { U.sibuk(y, false); er.textContent = e.message; er.hidden = false; });
    };
    y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
    return mo;
  }

  function formKolom(d) {
    var irK = d.kolom.filter(function (k) { return k.tipe === 'ir'; })[0], ps = d.kolom.filter(function (k) { return k.tipe === 'persen'; });
    var baris = function (k) { return '<div class="kr" data-id="' + (k ? k.id : '') + '" style="display:grid;grid-template-columns:1fr 84px 34px 34px;gap:8px;align-items:center;margin-bottom:8px"><input class="inp" data-f="nama" maxlength="40" value="' + esc(k ? k.nama : '') + '" placeholder="Nama kolom"><input class="inp" data-f="persen" inputmode="decimal" value="' + (k ? k.persen : '') + '" placeholder="%"><label title="Tampilkan" style="display:grid;place-items:center"><input type="checkbox" data-f="aktif"' + (!k || k.aktif ? ' checked' : '') + '></label><button type="button" class="iconbtn" data-del aria-label="Hapus kolom">' + ic('sampah') + '</button></div>'; };
    var mo = U.modal({ judul: 'Atur Kolom & Persen', lebar: 600, isi: '<div class="fld"><label class="lb">Persen “' + esc(irK ? irK.nama : '5% dari IR') + '”</label><input class="inp" id="irp" inputmode="decimal" value="' + (irK ? irK.persen : 5) + '"></div>' +
      '<div class="fld"><label class="lb">Persen kolom pembagian dihitung dari</label><select class="sel" id="dsr"><option value="jatah"' + (d.dasar === 'jatah' ? ' selected' : '') + '>Jatah (Infaq dikurangi 5% IR)</option><option value="infaq"' + (d.dasar === 'infaq' ? ' selected' : '') + '>Infaq penuh</option></select></div>' +
      '<div class="small" style="display:grid;grid-template-columns:1fr 84px 34px 34px;gap:8px;font-weight:600;margin:14px 0 6px"><span>Kolom</span><span>Persen</span><span title="Tampilkan">Tampil</span><span></span></div><div id="kl">' + ps.map(baris).join('') + '</div>' +
      '<button type="button" class="btn" id="kb">' + ic('tambah', 'sm') + 'Tambah kolom</button><p class="emsg" id="er" hidden></p>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    var kl = mo.querySelector('#kl'), hapus = [];
    mo.querySelector('[data-n]').onclick = mo.tutup;
    mo.querySelector('#kb').onclick = function () { kl.insertAdjacentHTML('beforeend', baris(null)); kl.lastChild.querySelector('input').focus(); };
    mo.addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (!b) return; var r = b.closest('.kr'); if (r.getAttribute('data-id')) hapus.push(r.getAttribute('data-id')); r.remove(); });
    var y = mo.querySelector('[data-y]');
    y.onclick = function () {
      var er = mo.querySelector('#er'); er.hidden = true;
      var aksi = [], pr = function (v) { return Number(String(v).replace(',', '.')); };
      aksi.push(['rekap.setelan', { ir: pr(mo.querySelector('#irp').value), dasar: mo.querySelector('#dsr').value }]);
      hapus.forEach(function (id) { aksi.push(['rekap.kolom.hapus', { id: id }]); });
      var salah = '';
      kl.querySelectorAll('.kr').forEach(function (r) {
        var nama = r.querySelector('[data-f=nama]').value.trim(), pc = pr(r.querySelector('[data-f=persen]').value || 0), id = r.getAttribute('data-id');
        if (!nama && !id) return; if (!nama) { salah = 'Nama kolom tidak boleh kosong.'; return; }
        var lama = id && ps.filter(function (k) { return k.id === id; })[0], ak = r.querySelector('[data-f=aktif]').checked;
        if (lama && lama.nama === nama && lama.persen === pc && lama.aktif === ak) return;
        aksi.push(['rekap.kolom.save', { id: id || undefined, nama: nama, persen: pc, aktif: ak }]);
      });
      if (salah) { er.textContent = salah; er.hidden = false; return; }
      U.sibuk(y, true);
      var jalan = aksi.reduce(function (p, a, i) { return p.then(function () { return T(a[0], a[1], i === aksi.length - 1 ? { sesudah: [['rekap.get', { periode: d.periode }]] } : {}); }); }, Promise.resolve());
      jalan.then(function () { mo.tutup(); U.toast('Pengaturan kolom disimpan', 'ok'); R.muatUlang(); }, function (e) { U.sibuk(y, false); er.textContent = e.message; er.hidden = false; });
    };
  }

  function unduh(d) {
    var ks = aktif(d), irK = d.kolom.filter(function (k) { return k.tipe === 'ir'; })[0], rows = [['Rekap Sambung ' + U.bulanNama(d.periode)], ['No', 'Nama Jamaah', 'Infaq', irK ? irK.nama : '5% dari IR', 'Jatah'].concat(ks.map(function (k) { return k.nama; }))];
    var tot = [0, 0, 0].concat(ks.map(function () { return 0; }));
    d.baris.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); }).forEach(function (b, i) {
      var h = hitung(b, d), r = [i + 1, b.nama, b.infaq, h.v.ir, h.v.jatah].concat(ks.map(function (k) { return h.v[k.id]; })); rows.push(r);
      for (var j = 2; j < r.length; j++) tot[j - 2] += r[j];
    });
    rows.push(['', 'TOTAL'].concat(tot));
    U.unduh('Rekap-Sambung-' + d.periode + '.csv', U.csv(rows), 'text/csv;charset=utf-8');
  }

  function isi(ctx) {
    var d = ctx.data, div = ctx.div, st = ctx.st, t = tabel(d, st), ks = aktif(d);
    var el = div.querySelector('#rkw'); el.innerHTML = t.html;
    var ed = edit();
    div.querySelector('#rkn').textContent = d.kas ? 'Infaq ' + U.bulanNama(d.periode) + ' (' + U.rp(d.kas.nominal) + ') otomatis tercatat di Kas.' : 'Belum ada Infaq bulan ini; saat Infaq diisi, totalnya otomatis dicatat di Kas.';
    if (ed) {
      el.onclick = function (e) {
        var be = e.target.closest('[data-e]'), bh = e.target.closest('[data-h]');
        if (be) formBaris(d, d.baris.filter(function (x) { return x.id === be.getAttribute('data-e'); })[0]);
        if (bh) { var b = d.baris.filter(function (x) { return x.id === bh.getAttribute('data-h'); })[0];
          U.konfirmasi('Hapus ' + b.nama + '?', 'Baris rekap ' + U.bulanNama(d.periode) + ' dihapus dan total Infaq di Kas ikut diperbarui.', 'Ya, hapus', true).then(function (ya) {
            if (ya) T('rekap.row.hapus', { id: b.id }, { sesudah: [['rekap.get', { periode: d.periode }], ['trx.all', {}]] }).then(function () { U.toast('Dihapus', 'ok'); R.muatUlang(); }, function (er) { U.toast(er.message, 'err'); }); }); }
      };
    }
    void ks;
  }

  R.daftar('rekap', {
    kerangka: 'tabel', cari: 'Cari nama jamaah…',
    muat: function (q, st) { st = st || {}; return [['rekap.get', { periode: st.bln || bulanIni() }]]; },
    ubahCari: function (ctx) { if (ctx.data) isi(ctx); },
    render: function (ctx, d) {
      var st = ctx.st; st.bln = d[0].periode; var x = d[0], ed = edit();
      var belumAtur = admin() && aktif(x).every(function (k) { return !k.persen; });
      return '<div class="ph"><div><h1>Rekap Sambung</h1><p>Infaq per jamaah dan pembagiannya</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (ed ? '<button class="btn pri" id="rt">' + ic('tambah', 'sm') + 'Tambah Jamaah</button><button class="btn" id="rs">' + ic('salin', 'sm') + 'Salin dari bulan lalu</button>' : '') +
        (admin() ? '<button class="btn" id="rk">' + ic('tabel', 'sm') + 'Atur Kolom & Persen</button>' : '') + '<button class="btn" id="rx">' + ic('unduh', 'sm') + 'Unduh Excel</button></div></div>' +
        '<div class="card" style="padding:12px 16px;margin-bottom:12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="iconbtn" id="rp" aria-label="Bulan sebelumnya">' + ic('kiri') + '</button><b id="rbn" style="min-width:150px;text-align:center">' + U.bulanNama(x.periode) + '</b><button class="iconbtn" id="rn" aria-label="Bulan berikutnya">' + ic('kanan') + '</button><span class="small" id="rkn" style="color:var(--ink2);margin-left:6px"></span></div>' +
        (belumAtur ? '<div class="card" style="padding:12px 16px;margin-bottom:12px;border-left:4px solid #f5b335"><b>Persen belum diatur.</b> <span class="small">Klik <b>Atur Kolom &amp; Persen</b> lalu isi persen tiap kolom. Sampai itu, kolom pembagian terisi 0 (bisa diisi manual per jamaah).</span></div>' : '') +
        '<div class="card rkc" style="padding:0"><div class="rkw" id="rkw"></div></div><p class="small" style="color:var(--ink2);margin:10px 4px">Angka bertanda <span class="mn" style="padding:0 6px">biru</span> diisi manual (menimpa hitungan otomatis).</p>';
    },
    pasang: function (ctx, d) {
      var st = ctx.st, div = ctx.div; ctx.data = d[0]; isi(ctx);
      var gantiBln = function (n) { st.bln = U.geserBulan(d[0].periode, n); R.muatUlang(); };
      div.querySelector('#rp').onclick = function () { gantiBln(-1); }; div.querySelector('#rn').onclick = function () { gantiBln(1); };
      div.querySelector('#rx').onclick = function () { unduh(d[0]); };
      var rt = div.querySelector('#rt'); if (rt) rt.onclick = function () { formBaris(d[0], null); };
      var rk = div.querySelector('#rk'); if (rk) rk.onclick = function () { formKolom(d[0]); };
      var rs = div.querySelector('#rs'); if (rs) rs.onclick = function () {
        var dari = U.geserBulan(d[0].periode, -1);
        U.konfirmasi('Salin jamaah dari ' + U.bulanNama(dari) + '?', 'Nama jamaah disalin ke ' + U.bulanNama(d[0].periode) + ' dengan Infaq 0 (nama yang sudah ada dilewati).', 'Salin').then(function (ya) {
          if (ya) T('rekap.salin', { dari: dari, ke: d[0].periode }, { sesudah: [['rekap.get', { periode: d[0].periode }]] }).then(function (r) { U.toast(r.ditambah + ' jamaah disalin', 'ok'); R.muatUlang(); }, function (e) { U.toast(e.message, 'err'); }); });
      };
    }
  });
})();
