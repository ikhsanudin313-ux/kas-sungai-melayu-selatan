/* pwa.js — pasang di HP (Android: tombol Pasang; iPhone: petunjuk Bagikan → Layar Utama) + pembaruan senyap */
(function () {
  'use strict';
  var tunda = null;
  var standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };
  var ios = function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream; };
  var PWA = window.PWA = {
    bisa: function () { return !standalone() && (!!tunda || ios()); },
    pasang: function () {
      if (tunda) { var p = tunda; tunda = null; p.prompt(); return p.userChoice.then(function () { var b = document.getElementById('pwa-login'); if (b) b.remove(); }); }
      if (ios() && window.U) U.modal({ judul: 'Pasang di iPhone / iPad', isi: '<ol style="margin:0;padding-left:20px;line-height:1.9"><li>Buka aplikasi ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.</li></ol>' });
      return Promise.resolve();
    },
    tombolLogin: function () {
      var kartu = document.querySelector('.login-card'); if (!kartu || !PWA.bisa() || document.getElementById('pwa-login')) return;
      var b = document.createElement('button'); b.id = 'pwa-login'; b.type = 'button'; b.className = 'btn blk'; b.style.marginTop = '14px';
      b.innerHTML = (window.ic ? ic('unduh', 'sm') : '') + 'Pasang aplikasi di HP'; b.onclick = PWA.pasang; kartu.appendChild(b);
    }
  };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); tunda = e; PWA.tombolLogin(); });
  window.addEventListener('appinstalled', function () { tunda = null; if (window.U) U.toast('Aplikasi terpasang'); });

  if ('serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(location.protocol + '//' + location.host)) {
    window.addEventListener('load', function () {
      var ada = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (!reg) return;
        reg.addEventListener('updatefound', function () {
          var n = reg.installing; if (!n) return;
          n.addEventListener('statechange', function () {
            if (n.state === 'installed' && navigator.serviceWorker.controller && window.U) {
              U.toast('Versi baru siap. Tutup lalu buka lagi aplikasi untuk memakainya.');
            }
          });
        });
      }, function () { });
      void ada;
    });
  }
})();
