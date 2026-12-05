// Lets Chrome install Hisaab as an app. Pages come from the network; the last copy opens the app offline.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone();
    caches.open('hisaab').then(function (c) { c.put('./', copy); });
    return r;
  }).catch(function () { return caches.match('./'); }));
});
