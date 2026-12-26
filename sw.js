/* Nomi service worker — offline shell so the plan opens in the supermarket */
var VERSION = 'dw-v19';
var WAIT_MS = 2500;
var ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'firebase-config.js', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      /* Fetch the new shell even if GitHub Pages' HTTP cache still has the
         previous version. An offline upgrade must never cache old reset code. */
      return c.addAll(ASSETS.map(function (path) { return new Request(path, { cache: 'no-store' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    })
  );
  // deliberately no clients.claim(): a first install shouldn't seize the page
  // mid-session. It controls from the next load, and skipWaiting still hands
  // an *update* straight over to the already-controlled page.
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // App shell: network-first so updates land, cache fallback for offline.
  // The fetch deliberately bypasses the browser's own HTTP cache: GitHub Pages
  // serves index.html with max-age=600, so a plain fetch here would hand back
  // a ten-minute-old shell and a fresh deploy would look like it never shipped.
  if (url.origin === location.origin) {
    var fresh = new Request(e.request.url, { cache: 'no-store', credentials: 'same-origin' });
    var copyOf = function () { return caches.match(e.request, { ignoreSearch: true }); };
    var saved = function () {
      return copyOf().then(function (hit) { return hit || caches.match('index.html'); });
    };
    var net = fetch(fresh).then(function (res) {
      if (res.status >= 500) throw new Error('server error');
      if (res.ok) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    });
    // One bar of signal is worse than none: a request can hang for a minute.
    // After WAIT_MS open the saved copy; the fetch still finishes for next time.
    var slow = new Promise(function (resolve) {
      setTimeout(function () { copyOf().then(function (hit) { if (hit) resolve(hit); }); }, WAIT_MS);
    });
    e.respondWith(Promise.race([net.catch(saved), slow]));
    e.waitUntil(net.catch(function () {}));
  }
  // Cross-origin (Firebase SDK): let the browser handle it normally.
});
