/* pages5.js — Rekap Sambung (v2): setoran infaq per tanggal, pembagian diisi manual per jamaah */
(function () {
  'use strict';
  var esc = U.esc, R = Router;
  var bisaInput = function () { return S.me && (S.me.role === 'pengurus' || S.me.role === 'ku'); };
  var pengurus = function () { return S.me && S.me.role === 'pengurus'; };
  var bulanIni = function () { return U.hariIni().slice(0, 7); };
  var num = function (v) { return Math.round(Number(String(v).replace(/[^\d]/g, '')) || 0); };
  var rp = function (n) { return n ? U.angka(n) : '<span style="color:var(--ink3,#94a3b8)">0</span>'; };
  var tglTampil = function (s) { var p = String(s).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; };
  var IR = 5;

  /* hitungan satu jamaah: Infaq = total setoran bulan itu; IR & Jatah otomatis; pembagian = isian manual */
  function turunan(b, d, kol) {
    var infaq = b.infaq || 0, ir = Math.round(infaq * (d.ir || IR) / 100), jatah = Math.max(0, infaq - ir);
    var ov = b.ov || {}, v = {}, pembagian = 0;
    kol.forEach(function (k) { v[k.id] = Number(ov[k.id]) || 0; pembagian += v[k.id]; });
    return { infaq: infaq, ir: ir, jatah: jatah, v: v, total: infaq + pembagian };
  }

  function tabel(d, st) {
    var kol = d.kolom.filter(function (k) { return k.aktif; }), ed = bisaInput();
    var tot = { infaq: 0, ir: 0, jatah: 0, total: 0 }; kol.forEach(function (k) { tot[k.id] = 0; });
    var q = (st.q || '').toLowerCase();
    var baris = d.baris.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); });
    var rows = baris.map(function (b, i) {
      var h = turunan(b, d, kol);
      tot.infaq += h.infaq; tot.ir += h.ir; tot.jatah += h.jatah; tot.total += h.total;
      kol.forEach(function (k) { tot[k.id] += h.v[k.id]; });
      if (q && b.nama.toLowerCase().indexOf(q) < 0) return '';
      return '<tr data-id="' + esc(b.id) + '"><td class="no">' + (i + 1) + '</td><td class="nm">' + esc(b.nama) +
        (b.catatan ? '<div class="small" style="font-weight:400;color:var(--ink2)">' + esc(b.catatan) + '</div>' : '') + '</td>' +
        '<td class="n"><b>' + rp(h.infaq) + '</b></td><td class="n">' + rp(h.ir) + '</td><td class="n">' + rp(h.jatah) + '</td>' +
        kol.map(function (k) { return '<td class="n">' + rp(h.v[k.id]) + '</td>'; }).join('') +
        '<td class="n"><b>' + rp(h.total) + '</b></td>' +
        (ed ? '<td class="ak"><button class="iconbtn" data-p="' + esc(b.id) + '" aria-label="Atur pembagian ' + esc(b.nama) + '">' + ic('pensil') + '</button></td>' : '') + '</tr>';
    }).join('');
    var kosong = '<tr><td colspan="' + (6 + kol.length + (ed ? 1 : 0)) + '" style="text-align:center;padding:28px;color:var(--ink2)">Belum ada jamaah.' + (ed ? ' Klik <b>Kelola Jamaah</b> untuk menambah nama.' : '') + '</td></tr>';
    var head = '<th class="no">No</th><th class="nm">Nama Jamaah</th><th class="n">Infaq (%)</th><th class="n">5% dari IR</th><th class="n">Jatah</th>' +
      kol.map(function (k) { return '<th class="n">' + esc(k.nama) + '</th>'; }).join('') + '<th class="n">Total</th>' + (ed ? '<th></th>' : '');
    var foot = '<tr class="tt"><td></td><td class="nm">TOTAL (' + d.baris.length + ' jamaah)</td><td class="n">' + U.angka(tot.infaq) + '</td><td class="n">' + U.angka(tot.ir) + '</td><td class="n">' + U.angka(tot.jatah) + '</td>' +
      kol.map(function (k) { return '<td class="n">' + U.angka(tot[k.id]) + '</td>'; }).join('') + '<td class="n">' + U.angka(tot.total) + '</td>' + (ed ? '<td></td>' : '') + '</tr>';
    return '<table class="rk"><thead><tr>' + head + '</tr></thead><tbody>' + (rows || kosong) + '</tbody><tfoot>' + (d.baris.length ? foot : '') + '</tfoot></table>';
  }

  function daftarSetoran(d) {
    var ed = bisaInput(), s = d.setoran;
    if (!s.length) return '<p class="small" style="color:var(--ink2);margin:0;padding:14px 16px">Belum ada setoran di bulan ini.</p>';
    return '<div class="rkw"><table class="rk"><thead><tr><th class="nm">Tanggal</th><th class="nm">Nama Jamaah</th><th class="n">Infaq</th><th class="nm">Catatan</th>' + (ed ? '<th class="ak"></th>' : '') + '</tr></thead><tbody>' +
      s.map(function (x) {
        return '<tr><td class="nm">' + tglTampil(x.tanggal) + '</td><td class="nm">' + esc(x.nama) + '</td><td class="n">' + U.angka(x.infaq) + '</td><td class="nm">' + esc(x.catatan || '') + '</td>' +
          (ed ? '<td class="ak"><button class="iconbtn" data-se="' + esc(x.id) + '" aria-label="Ubah setoran">' + ic('pensil') + '</button><button class="iconbtn" data-sh="' + esc(x.id) + '" aria-label="Hapus setoran">' + ic('sampah') + '</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* Input / ubah satu setoran */
  function formSetoran(d, s, st) {
    var ada = !!s, jam = d.jamaah || [];
    var tgl0 = ada ? s.tanggal : (bulanIni() === d.periode ? U.hariIni() : d.periode + '-01');
    var opsi = jam.map(function (j) { return '<option value="' + esc(j.id) + '"' + (ada && s.jamaah_id === j.id ? ' selected' : '') + '>' + esc(j.nama) + '</option>'; }).join('');
    var mo = U.modal({ judul: ada ? 'Ubah Setoran' : 'Input Setoran', lebar: 520, isi: '<form id="fs" autocomplete="off" novalidate>' +
      '<div class="fld"><label class="lb">Tanggal setoran</label><input class="inp" type="date" name="tanggal" value="' + tgl0 + '"></div>' +
      '<div class="fld"><label class="lb">Nama jamaah</label>' + (jam.length ? '<select class="sel" name="jamaah">' + opsi + '</select>' : '<p class="small" style="color:var(--ink2);margin:0">Belum ada jamaah. Tutup, lalu klik <b>Kelola Jamaah</b> untuk menambah nama.</p>') + '</div>' +
      '<div class="fld"><label class="lb">Infaq (Rp)</label><input class="inp" name="infaq" inputmode="numeric" value="' + (ada ? U.angka(s.infaq) : '') + '" placeholder="0"></div>' +
      '<div class="fld"><label class="lb">Catatan (opsional)</label><input class="inp" name="catatan" maxlength="200" value="' + esc(ada ? s.catatan : '') + '"></div>' +
      '<p class="emsg" id="er" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y' + (jam.length ? '' : ' disabled') + '>Simpan</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
    f.infaq.addEventListener('input', function () { var n = num(f.infaq.value); f.infaq.value = n ? U.angka(n) : ''; });
    var kirim = function () {
      var er = mo.querySelector('#er'), tgl = f.tanggal.value, msg = '';
      er.hidden = true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) msg = 'Tanggal wajib diisi.';
      else if (!f.jamaah) msg = 'Tambahkan jamaah dulu.';
      else if (!num(f.infaq.value)) msg = 'Infaq harus lebih dari 0.';
      if (msg) { er.textContent = msg; er.hidden = false; return; }
      var p = { tanggal: tgl, jamaah_id: f.jamaah.value, infaq: num(f.infaq.value), catatan: f.catatan.value };
      if (ada) p.id = s.id;
      U.sibuk(y, true);
      T('rekap.setoran.save', p, { sesudah: [['rekap.get', { periode: d.periode }], ['trx.all', {}]] }).then(function () {
        mo.tutup(); U.toast(ada ? 'Setoran diubah' : 'Setoran tersimpan', 'ok');
        st.bln = tgl.slice(0, 7); R.muatUlang();
      }, function (e) { U.sibuk(y, false); er.textContent = e.message; er.hidden = false; });
    };
    y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
    return mo;
  }

  /* Pembagian manual untuk satu jamaah di bulan ini */
  function formPembagian(d, b) {
    var kol = d.kolom.filter(function (k) { return k.aktif; }), ov = b.ov || {};
    var isiKolom = kol.length ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      kol.map(function (k) { return '<div class="fld" style="margin:0"><label class="lb" style="font-size:12px">' + esc(k.nama) + '</label><input class="inp" data-k="' + esc(k.id) + '" inputmode="numeric" value="' + (ov[k.id] ? U.angka(ov[k.id]) : '') + '" placeholder="0"></div>'; }).join('') + '</div>'
      : '<p class="small" style="color:var(--ink2);margin:0">Belum ada kolom pembagian. Pengurus bisa menambah lewat <b>Atur Kolom</b>.</p>';
    var mo = U.modal({ judul: 'Pembagian · ' + b.nama, lebar: 560, isi: '<form id="fp" autocomplete="off" novalidate>' +
      '<p class="small" style="color:var(--ink2);margin:0 0 10px">Infaq bulan ini: <b>' + U.rp(b.infaq) + '</b>. Isi nominal tiap pos sesuai pembagian jamaah ini. Kosong dianggap 0.</p>' +
      isiKolom + '<div class="fld" style="margin-top:10px"><label class="lb">Catatan (opsional)</label><input class="inp" name="catatan" maxlength="200" value="' + esc(b.catatan || '') + '"></div>' +
      '<p class="emsg" id="er" hidden></p></form>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    mo.querySelectorAll('input[data-k]').forEach(function (i) { i.addEventListener('input', function () { var n = num(i.value); i.value = n ? U.angka(n) : ''; }); });
    var f = mo.querySelector('form'), y = mo.querySelector('[data-y]');
    var kirim = function () {
      var o = {}; mo.querySelectorAll('input[data-k]').forEach(function (i) { o[i.getAttribute('data-k')] = num(i.value); });
      U.sibuk(y, true);
      T('rekap.ov.save', { periode: d.periode, nama: b.nama, ov: o, catatan: f.catatan.value }, { sesudah: [['rekap.get', { periode: d.periode }]] }).then(function () {
        mo.tutup(); U.toast('Pembagian tersimpan', 'ok'); R.muatUlang();
      }, function (e) { U.sibuk(y, false); var er = mo.querySelector('#er'); er.textContent = e.message; er.hidden = false; });
    };
    y.onclick = kirim; f.onsubmit = function (e) { e.preventDefault(); kirim(); };
    return mo;
  }

  /* Daftar nama jamaah: tambah & hapus */
  function formJamaah(d) {
    var daftar = (d.jamaah || []).map(function (j) {
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)"><span>' + esc(j.nama) + '</span><button type="button" class="iconbtn" data-hapus="' + esc(j.id) + '" aria-label="Hapus ' + esc(j.nama) + '">' + ic('sampah') + '</button></div>';
    }).join('') || '<p class="small" style="color:var(--ink2)">Belum ada jamaah.</p>';
    var mo = U.modal({ judul: 'Kelola Jamaah', lebar: 520, isi: '<div style="display:flex;gap:8px"><input class="inp" id="nj" maxlength="80" placeholder="Nama jamaah" style="flex:1"><button type="button" class="btn pri" id="tj">' + ic('tambah', 'sm') + 'Tambah</button></div>' +
      '<p class="emsg" id="er" hidden></p><div style="margin-top:12px">' + daftar + '</div>', tombol: '<button class="btn" data-n>Tutup</button>' });
    mo.querySelector('[data-n]').onclick = mo.tutup;
    var nj = mo.querySelector('#nj'), er = mo.querySelector('#er');
    var gagal = function (e) { er.textContent = e.message; er.hidden = false; };
    mo.querySelector('#tj').onclick = function () {
      er.hidden = true;
      if (!nj.value.trim()) { gagal({ message: 'Nama jamaah wajib diisi.' }); return; }
      T('rekap.jamaah.tambah', { nama: nj.value }, { sesudah: [['rekap.get', { periode: d.periode }]] }).then(function () {
        mo.tutup(); U.toast('Jamaah ditambahkan', 'ok'); R.muatUlang();
      }, gagal);
    };
    mo.querySelectorAll('[data-hapus]').forEach(function (bt) {
      bt.onclick = function () {
        var j = d.jamaah.filter(function (x) { return x.id === bt.getAttribute('data-hapus'); })[0];
        mo.tutup();
        U.konfirmasi('Hapus ' + j.nama + '?', 'Nama jamaah dihapus dari daftar. Jamaah yang sudah punya setoran tidak bisa dihapus.', 'Ya, hapus', true).then(function (ya) {
          if (!ya) return;
          T('rekap.jamaah.hapus', { id: j.id }, { sesudah: [['rekap.get', { periode: d.periode }]] }).then(function () { U.toast('Jamaah dihapus', 'ok'); R.muatUlang(); }, function (e) { U.toast(e.message, 'err'); });
        });
      };
    });
    return mo;
  }

  /* Nama kolom pembagian (Pengurus): tanpa persen */
  function formKolom(d) {
    var pm = d.kolom;
    var baris = function (k) {
      return '<div class="kr" data-id="' + (k ? esc(k.id) : '') + '" style="display:grid;grid-template-columns:1fr 34px 34px;gap:8px;align-items:center;margin-bottom:8px"><input class="inp" data-f="nama" maxlength="40" value="' + esc(k ? k.nama : '') + '" placeholder="Nama kolom"><label title="Tampilkan" style="display:grid;place-items:center"><input type="checkbox" data-f="aktif"' + (!k || k.aktif ? ' checked' : '') + '></label><button type="button" class="iconbtn" data-del aria-label="Hapus kolom">' + ic('sampah') + '</button></div>';
    };
    var mo = U.modal({ judul: 'Atur Kolom Pembagian', lebar: 560, isi: '<p class="small" style="color:var(--ink2);margin:0 0 12px">Hanya nama kolom. Nominal tiap pos diisi per jamaah lewat tombol pensil di tabel.</p>' +
      '<div class="small" style="display:grid;grid-template-columns:1fr 34px 34px;gap:8px;font-weight:600;margin:0 0 6px"><span>Kolom</span><span title="Tampilkan">Tampil</span><span></span></div><div id="kl">' + pm.map(baris).join('') + '</div>' +
      '<button type="button" class="btn" id="kb">' + ic('tambah', 'sm') + 'Tambah kolom</button><p class="emsg" id="er" hidden></p>', tombol: '<button class="btn" data-n>Batal</button><button class="btn pri" data-y>Simpan</button>' });
    var kl = mo.querySelector('#kl'), hapus = [];
    mo.querySelector('[data-n]').onclick = mo.tutup;
    mo.querySelector('#kb').onclick = function () { kl.insertAdjacentHTML('beforeend', baris(null)); kl.lastChild.querySelector('input').focus(); };
    kl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]'); if (!b) return;
      var r = b.closest('.kr'); if (r.getAttribute('data-id')) hapus.push(r.getAttribute('data-id')); r.remove();
    });
    var y = mo.querySelector('[data-y]');
    y.onclick = function () {
      var er = mo.querySelector('#er'), aksi = [], salah = ''; er.hidden = true;
      kl.querySelectorAll('.kr').forEach(function (r) {
        var nama = r.querySelector('[data-f=nama]').value.trim(), id = r.getAttribute('data-id') || undefined, ak = r.querySelector('[data-f=aktif]').checked;
        if (!nama) { if (id) salah = 'Nama kolom tidak boleh kosong.'; return; }
        var lama = id && pm.filter(function (k) { return k.id === id; })[0];
        if (lama && lama.nama === nama && !!lama.aktif === ak) return;
        aksi.push(['rekap.kolom.save', { id: id, nama: nama, aktif: ak }]);
      });
      hapus.forEach(function (id) { aksi.push(['rekap.kolom.hapus', { id: id }]); });
      if (salah) { er.textContent = salah; er.hidden = false; return; }
      if (!aksi.length) { mo.tutup(); return; }
      U.sibuk(y, true);
      var jalan = aksi.reduce(function (p, a, i) {
        return p.then(function () { return T(a[0], a[1], i === aksi.length - 1 ? { sesudah: [['rekap.get', { periode: d.periode }]] } : {}); });
      }, Promise.resolve());
      jalan.then(function () { mo.tutup(); U.toast('Kolom disimpan', 'ok'); R.muatUlang(); }, function (e) { U.sibuk(y, false); er.textContent = e.message; er.hidden = false; });
    };
    return mo;
  }

  function unduh(d) {
    var kol = d.kolom.filter(function (k) { return k.aktif; });
    var rows = [['Rekap Sambung ' + U.bulanNama(d.periode)], ['No', 'Nama Jamaah', 'Infaq', '5% dari IR', 'Jatah'].concat(kol.map(function (k) { return k.nama; })).concat(['Total'])];
    var sum = new Array(4 + kol.length).fill(0);
    d.baris.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); }).forEach(function (b, i) {
      var h = turunan(b, d, kol), r = [h.infaq, h.ir, h.jatah].concat(kol.map(function (k) { return h.v[k.id]; })).concat([h.total]);
      rows.push([i + 1, b.nama].concat(r));
      r.forEach(function (x, j) { sum[j] += x; });
    });
    rows.push(['', 'TOTAL'].concat(sum));
    U.unduh('Rekap-Sambung-' + d.periode + '.csv', U.csv(rows), 'text/csv;charset=utf-8');
  }

  function isi(ctx) {
    var d = ctx.data, div = ctx.div, st = ctx.st, ed = bisaInput();
    var el = div.querySelector('#rkw'), sl = div.querySelector('#rsl');
    el.innerHTML = tabel(d, st);
    sl.innerHTML = daftarSetoran(d);
    div.querySelector('#rkn').textContent = d.kas
      ? 'Total Infaq bulan ini (' + U.rp(d.kas.nominal) + ') otomatis tercatat di Kas.'
      : 'Belum ada setoran bulan ini. Saat setoran diisi, totalnya otomatis tercatat di Kas.';
    if (ed) {
      el.onclick = function (e) {
        var bp = e.target.closest('[data-p]'); if (!bp) return;
        var b = d.baris.filter(function (x) { return x.id === bp.getAttribute('data-p'); })[0];
        if (b) formPembagian(d, b);
      };
      sl.onclick = function (e) {
        var be = e.target.closest('[data-se]'), bh = e.target.closest('[data-sh]');
        if (be) formSetoran(d, d.setoran.filter(function (x) { return x.id === be.getAttribute('data-se'); })[0], st);
        if (bh) {
          var s = d.setoran.filter(function (x) { return x.id === bh.getAttribute('data-sh'); })[0];
          U.konfirmasi('Hapus setoran ' + s.nama + '?', 'Infaq ' + U.rp(s.infaq) + ' tanggal ' + tglTampil(s.tanggal) + ' dihapus, dan total Kas bulan ini ikut diperbarui.', 'Ya, hapus', true).then(function (ya) {
            if (ya) T('rekap.setoran.hapus', { id: s.id }, { sesudah: [['rekap.get', { periode: d.periode }], ['trx.all', {}]] }).then(function () { U.toast('Setoran dihapus', 'ok'); R.muatUlang(); }, function (er) { U.toast(er.message, 'err'); });
          });
        }
      };
    }
  }

  R.daftar('rekap', {
    kerangka: 'tabel', cari: 'Cari nama jamaah…',
    muat: function (q, st) { st = st || {}; return [['rekap.get', { periode: st.bln || bulanIni() }]]; },
    ubahCari: function (ctx) { if (ctx.data) isi(ctx); },
    render: function (ctx, d) {
      var st = ctx.st; st.bln = d[0].periode; var x = d[0], ed = bisaInput(), pg = pengurus();
      return '<div class="ph"><div><h1>Rekap Sambung</h1><p>Infaq per jamaah dan pembagiannya</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (ed ? '<button class="btn pri" id="ri">' + ic('tambah', 'sm') + 'Input Setoran</button><button class="btn" id="rj">' + ic('user-plus', 'sm') + 'Kelola Jamaah</button>' : '') +
        (pg ? '<button class="btn" id="rk">' + ic('tabel', 'sm') + 'Atur Kolom</button>' : '') +
        '<button class="btn" id="rx">' + ic('unduh', 'sm') + 'Unduh Excel</button></div></div>' +
        '<div class="card" style="padding:12px 16px;margin-bottom:12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="iconbtn" id="rp" aria-label="Bulan sebelumnya">' + ic('kiri') + '</button><b id="rbn" style="min-width:150px;text-align:center">' + U.bulanNama(x.periode) + '</b><button class="iconbtn" id="rn" aria-label="Bulan berikutnya">' + ic('kanan') + '</button><span class="small" id="rkn" style="color:var(--ink2);margin-left:6px"></span></div>' +
        '<div class="card rkc" style="padding:0"><div class="rkw" id="rkw"></div></div>' +
        '<p class="small" style="color:var(--ink2);margin:10px 4px">Kolom <b>Total</b> = Infaq + semua kolom pembagian. Jatah dan 5% dari IR tidak dijumlah lagi.</p>' +
        '<h2 style="font-size:17px;margin:18px 0 8px">Setoran bulan ini</h2><div class="card" style="padding:0" id="rsl"></div>';
    },
    pasang: function (ctx, d) {
      var st = ctx.st, div = ctx.div; ctx.data = d[0]; isi(ctx);
      var gantiBln = function (n) { st.bln = U.geserBulan(d[0].periode, n); R.muatUlang(); };
      div.querySelector('#rp').onclick = function () { gantiBln(-1); };
      div.querySelector('#rn').onclick = function () { gantiBln(1); };
      div.querySelector('#rx').onclick = function () { unduh(d[0]); };
      var ri = div.querySelector('#ri'); if (ri) ri.onclick = function () { formSetoran(d[0], null, st); };
      var rj = div.querySelector('#rj'); if (rj) rj.onclick = function () { formJamaah(d[0]); };
      var rk = div.querySelector('#rk'); if (rk) rk.onclick = function () { formKolom(d[0]); };
    }
  });
})();
