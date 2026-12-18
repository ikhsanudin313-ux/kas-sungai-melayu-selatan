/* Service worker — hanya menyimpan "cangkang" aplikasi (HTML/CSS/JS/ikon). Panggilan ke server Google TIDAK pernah disentuh. */
var VERSI = '4f0ffb4c';
var CACHE = 'kas-' + VERSI;
var CANGKANG = ["./","css/style.min.css?v=4f0ffb4c","js/app.min.js?v=4f0ffb4c","js/config.js?v=4f0ffb4c","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon.png"];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CANGKANG); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('kas-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;          // API Google & situs lain: biarkan langsung ke jaringan
  var navigasi = r.mode === 'navigate';
  var kunci = navigasi ? new Request(new URL('./', location.href).href) : r;
  /* config.js boleh diganti pemilik: jaringan dulu, cadangan cache. Lainnya: cache dulu (berkas berversi), segarkan di latar */
  if (u.pathname.slice(-13) === '/js/config.js') {
    e.respondWith(fetch(r).then(function (res) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(r, c); }); return res; }).catch(function () { return caches.match(r); }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (ca) {
    return ca.match(kunci, { ignoreSearch: false }).then(function (hit) {
      var jar = fetch(r).then(function (res) { if (res && res.ok) ca.put(kunci, res.clone()); return res; }).catch(function () { return hit; });
      return hit || jar;
    });
  }));
});
