// public/sw.js
// BLIXXOR PWA - Service Worker robuste et secours hors-ligne (v8)

const CACHE_NAME = 'blixxor-cache-v8';
const PRECACHE_ASSETS = [
  '/offline',
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Precache partiel', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // On ignore les requêtes non-GET, les APIs dynamiques, Supabase, Groq, WebSockets, HMR, etc.
  if (
    request.method !== 'GET' ||
    !request.url.startsWith('http') ||
    request.headers.get('range') ||
    request.destination === 'audio' ||
    request.destination === 'video' ||
    request.url.endsWith('.webm') ||
    request.url.includes('/api/') ||
    request.url.includes('supabase.co') ||
    request.url.includes('webpack-hmr') ||
    request.url.includes('turbopack')
  ) {
    return;
  }

  // 1. Requêtes de navigation (pages HTML)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        } catch {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offlinePage = await caches.match('/offline');
          if (offlinePage) return offlinePage;
          const homePage = await caches.match('/');
          if (homePage) return homePage;
          return new Response('<h1>Mode hors-ligne indisponible</h1>', {
            status: 503,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // 2. Autres ressources (JS, CSS, images, fonts)
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) {
        // Rafraîchissement en arrière-plan (Stale-While-Revalidate)
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          })
          .catch(() => {});
        return cached;
      }

      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      } catch {
        // Échec réseau + pas de cache : réponse vide propre au lieu de undefined
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })()
  );
});