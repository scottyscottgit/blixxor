const CACHE_NAME = 'blixxor-cache-v1';
const OFFLINE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(OFFLINE_URLS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // On ignore les requêtes non-GET et les requêtes d'authentification / API critiques
  if (request.method !== 'GET' || request.url.includes('/api/auth')) {
    return;
  }

  // Pour les pages et assets : Réseau en priorité, secours sur le cache si hors-ligne
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Si réponse valide, on met en cache une copie
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return response;
      })
      .catch(async () => {
        // En cas de panne réseau (zone blanche), on sert la version en cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        // Fallback sur la page d'accueil si navigation
        if (request.mode === 'navigate') {
          return caches.match('/');
        }
      })
  );
});