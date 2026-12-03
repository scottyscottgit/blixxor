const CACHE_NAME = 'blixxor-cache-v5';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // On ignore uniquement les WebSockets, HMR Dev et Supabase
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

  // Réseau d'abord, secours sur le cache si hors-ligne
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return response;
      })
      .catch(async () => {
        // Recherche dans le cache en ignorant les paramètres (?projectId=...)
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;

        return new Response('Contenu indisponible hors-ligne', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
  );
});