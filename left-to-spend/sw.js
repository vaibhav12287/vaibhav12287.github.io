// Left to Spend: the page comes from the network; the last copy opens the app offline (its numbers are kept by the page).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone();
    caches.open('lts').then(function (c) { c.put('./', copy); });
    return r;
  }).catch(function () { return caches.match('./'); }));
});
