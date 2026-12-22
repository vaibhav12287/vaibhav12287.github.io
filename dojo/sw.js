// Dojo: every page is self-contained (build.py inlines the app code), so a page never mixes two builds.
// Pages come from the network and fall back to this device's copy when offline or slow (4 s). Every page is cached at
// install, so a topic opens offline even if it was never opened online. Only "dojo-v-" caches are ever deleted: the
// site's other apps keep theirs.
var CACHE = "dojo-v-90cd966500", EXT = "dojo-ext", FILES = ["./", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "dsa/", "sd/", "net/", "ai/"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("dojo-v-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// A page is used only once it has fully arrived within 4 s; a slow or failed download, or a server error, gets the
// device's copy instead when there is one.
function page(r) {
  return caches.open(CACHE).then(function (c) {
    var copy = c.match(r, { ignoreSearch: true });
    return new Promise(function (resolve) {
      var sent = false;
      function give(res) { if (!sent && res) { sent = true; resolve(res); } }
      var slow = setTimeout(function () { copy.then(give); }, 4000);
      fetch(r).then(function (res) {
        if (!res.ok) return copy.then(function (hit) { clearTimeout(slow); give(hit || res); });
        return res.blob().then(function (b) {
          var full = new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers });
          if (!res.redirected) c.put(r, full.clone());
          clearTimeout(slow);
          give(full);
        });
      }).catch(function () {
        clearTimeout(slow);
        copy.then(function (hit) { give(hit || Response.error()); });
      });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === self.location.origin) {
    if (u.pathname.indexOf(new URL("./", self.location).pathname) !== 0) return;  // the site's other apps aren't ours
    if (r.mode === "navigate") { e.respondWith(page(r)); return; }
    e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r); }));
  } else if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(EXT).then(function (c) {
      return c.match(r).then(function (hit) {
        return hit || fetch(r).then(function (res) { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; });
      });
    }));
  }
});
