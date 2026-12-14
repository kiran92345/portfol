/* ==========================================================================
   sw.js — Offline-Capable Service Worker for Installable PWA
   ========================================================================== */

const CACHE_NAME = 'yaswanth-portfolio-v1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './css/animations.css',
  './css/responsive.css',
  './js/config.js',
  './js/projects.js',
  './js/storage.js',
  './js/particles.js',
  './js/antigravity.js',
  './js/rubber-segment.js',
  './js/scrambled-text.js',
  './js/specular-button.js',
  './js/text-loop.js',
  './js/depth-carousel.js',
  './js/metallic-paint.js',
  './js/effects.js',
  './js/main.js',
  './assets/images/profile-portrait.png',
  './assets/images/thunder.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isDocOrCode =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    request.destination === 'style' ||
    request.destination === 'script';

  if (isDocOrCode) {
    // Network-first so pushed updates go live immediately, falling back to cache offline
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(request).then((hit) => hit || (request.mode === 'navigate' ? caches.match('./index.html') : undefined))
        )
    );
    return;
  }

  // Cache-first for static images and icons
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
    )
  );
});
