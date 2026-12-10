// Offline cache. App files: always try the network first (so updates show at once),
// fall back to the cached copy when offline.
// Covers: cache on first view. Bump VERSION when the file list changes.
// The origin jungleskrog.github.io is shared with other apps (EVE): only this app's own old caches are ever deleted.
const VERSION = "antilibrary-v22";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/app.css", "css/fonts.css", "css/year.css",
  "js/main.js", "js/store.js", "js/backup.js", "js/domain.js", "js/keys.js", "js/ids.js", "js/csv.js", "js/format.js", "js/migrations.js", "js/model.js", "js/helper.js", "js/order.js", "js/goodreads.js", "js/library.js", "js/year.js", "js/sync.js", "js/gdrive.js", "js/config.js", "js/calib.js", "js/links.js", "bookmarklet.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "fonts/source-serif-4-normal-latin.woff2", "fonts/source-serif-4-italic-latin.woff2",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("antilibrary-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async cache => {
      try {
        const res = await fetch(req, { cache: "no-cache" });
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req, { ignoreSearch: true })) || Response.error();
      }
    }));
  } else if (/gr-assets\.com|goodreads\.com|openlibrary\.org/.test(url.hostname) && req.destination === "image") {
    e.respondWith(caches.open("covers").then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    }));
  }
});
