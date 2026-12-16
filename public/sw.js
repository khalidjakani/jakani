/* Noor Al-Azkar service worker — offline support (original implementation) */
const SHELL = 'noor-shell-v1';
const RUNTIME = 'noor-runtime-v1';
const AUDIO_CACHE = 'noor-audio-v1';
const TEXT_CACHE = 'noor-text-v1';

const PRECACHE = [
  './',
  './index.html',
  './icons/icon-512.png',
  './manifest.webmanifest',
  './quran/quran.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => ![SHELL, RUNTIME, AUDIO_CACHE, TEXT_CACHE].includes(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isAudio = url.hostname === 'cdn.islamic.network' || url.hostname === 'everyayah.com' || url.hostname === 'cdn.mp3quran.net' || url.hostname === 'download.quranicaudio.com';
  const isTranslation = url.hostname === 'cdn.jsdelivr.net';
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

  // downloaded audio & translations: cache-first (keeps them offline)
  if (isAudio || isTranslation) {
    event.respondWith(
      caches.open(isAudio ? AUDIO_CACHE : TEXT_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch (err) {
          return hit || Response.error();
        }
      })
    );
    return;
  }

  // fonts: cache-first
  if (isFont) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // same-origin: stale-while-revalidate (app shell works offline after first visit)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(RUNTIME).then(async (cache) => {
        const hit = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok && (res.type === 'basic' || res.type === 'default')) cache.put(req, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || network;
      })
    );
    return;
  }

  // navigations: fall back to the cached shell when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => res)
        .catch(() => caches.match('./index.html'))
    );
  }
});
