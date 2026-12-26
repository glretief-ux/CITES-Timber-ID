/* Offline support. App files and data: network first, cache as fallback. Photos, drawings, fonts: cache first.
   Two caches: the app shell is replaced on each version; the offline library (photos, checklists) is kept. */
const V = "timberid-v17", LIB = "timberid-library";
const CORE = ["./", "index.html", "key.html", "check.html", "field.html", "about.html", "map.html", "delta.html", "compare.html", "record.html", "trainer.html",
  "identify/index.html", "identify/app.js", "identify/core.js",
  "manifest.webmanifest", "assets/app.css", "assets/common.js", "assets/pwa.js", "assets/lookup.js", "assets/loupe.js", "assets/trainer.js", "assets/boot.js", "assets/i18n.js", "assets/i18n/fr.json", "assets/i18n/es.json", "assets/key.js", "assets/features.js", "assets/check.js",
  "assets/photos.js", "assets/compare.js", "assets/record.js", "assets/pdf.js",
  "assets/map.js", "assets/world.json", "assets/icon.svg", "assets/icon-192.png", "assets/apple-touch-icon.png",
  ...["key", "check", "compare", "map", "record", "course", "field", "delta", "photoid", "sources", "trainer"].map(n => "assets/art/" + n + ".webp"),
  "data/timber.json", "byte.js", "byte-config.js",
  ...["sans-latin-400-normal", "sans-latin-ext-400-normal", "sans-latin-600-normal", "sans-latin-ext-600-normal", "sans-latin-400-italic",
      "sans-condensed-latin-500-normal", "sans-condensed-latin-600-normal"].map(n => "assets/fonts/ibm-plex-" + n + ".woff2")];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // Only remove this app's old caches: other apps on the same github.io address keep theirs.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("timberid-") && k !== V && k !== LIB).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const fixed = /\/(photos|schematics|assets\/fonts)\/(?!manifest\.json)|\.onnx$/.test(u.pathname);
  const data = /\/(checklist-(flora|fauna)|names-(flora|fauna)|wildlife)\.json$/.test(u.pathname);
  const name = (fixed && !/assets\/fonts/.test(u.pathname)) || data ? LIB : V;
  const find = o => caches.open(name).then(c => c.match(e.request, o));
  // "no-cache" asks the server whether the file changed, so a published update shows at the next opening.
  const net = () => fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(name).then(c => c.put(e.request, copy))); }
    return r;
  });
  e.respondWith(fixed
    ? find().then(r => r || net())
    : net().catch(err => find({ ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html") : null)).then(r => { if (r) return r; throw err; })));
});
