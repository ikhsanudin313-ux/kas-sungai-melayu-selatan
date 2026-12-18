/* start.js — dijalankan paling akhir, setelah semua halaman terdaftar */
(function () {
  'use strict';
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', App.mulai); else App.mulai();
})();
