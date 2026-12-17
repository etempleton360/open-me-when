// Open Me When: works offline after the first visit.
// Pages: network first (so updates show), falling back to the saved copy.
// Art, fonts and videos: saved copy first, refreshed in the background.
const CACHE = "omw-v1";
const CORE = ["./", "index.html", "manifest.webmanifest", "art/fern.webp", "art/koru.webp", "art/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  const isPage = r.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("/");
  const isOwnOrFont = url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!isOwnOrFont) return;
  if (isPage) {
    e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("index.html"))));
    return;
  }
  if (r.headers.has("range")) return; // let video seeking go straight to the network
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; }).catch(() => m);
    return m || net;
  }));
});
