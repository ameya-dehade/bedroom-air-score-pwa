'use strict';

// Bump the cache version whenever you deploy updated app files
const CACHE_NAME = 'bedroom-air-score-v1';

// Core local app shell files to pre-cache during install
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-maskable.svg'
];

// External assets used for styling and typography (cached best-effort for offline use)
const EXTERNAL_ORIGINS = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com'
];

const EXTERNAL_WARM_CACHE = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
];

// ============================================================
// Install: pre-cache local shell and warm-cache CDN assets
// ============================================================
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache each local file individually so one missing path never blocks install
      const localTasks = APP_SHELL.map((url) =>
        cache.add(url).catch(() => {})
      );

      // Warm-cache cross-origin script/stylesheet as opaque responses for offline styling
      const externalTasks = EXTERNAL_WARM_CACHE.map((url) =>
        fetch(url, { mode: 'no-cors' })
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              return cache.put(url, response);
            }
          })
          .catch(() => {})
      );

      await Promise.allSettled([...localTasks, ...externalTasks]);
    })
  );
});

// ============================================================
// Activate: clean up outdated caches and take control promptly
// ============================================================
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ============================================================
// Helper: identify requests eligible for caching
// ============================================================
function shouldHandleRequest(request) {
  if (request.method !== 'GET') return false;
  let url;
  try {
    url = new URL(request.url);
  } catch (err) {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.origin === self.location.origin) return true;
  return EXTERNAL_ORIGINS.includes(url.origin);
}

// ============================================================
// Fetch: network-first for HTML pages, stale-while-revalidate for assets
// ============================================================
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (!shouldHandleRequest(request)) return;

  // Navigation requests: prefer fresh HTML when online, fall back to cache offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'));
          return cached || Response.error();
        })
    );
    return;
  }

  // Static files, CDN Tailwind, and Google Fonts: serve fast from cache and refresh in background
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => null);

      if (cachedResponse) {
        event.waitUntil(fetchPromise);
        return cachedResponse;
      }
      return fetchPromise.then((response) => response || Response.error());
    })
  );
});