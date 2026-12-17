/* عمل بسيط: تخزين هيكل التطبيق للعمل بلا إنترنت (لا يخزّن صور الكاميرات) */
const CACHE = "eyes-shell-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  /* لا نتدخّل في صور/بثّ الكاميرات — تُترك للشبكة دائمًا */
  if (e.request.destination === "image" || url.pathname.endsWith("sw.js")) return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).catch(() => caches.match("./index.html")))
  );
});
