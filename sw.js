// RC Games — Root Service Worker
const CACHE = 'rc-games-v68';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Never cache mini-game assets or scripts (force network fetch with no-store)
  if (
    event.request.url.includes('/assets/orbital-slingshot-') ||
    event.request.url.includes('/assets/tetris-') ||
    event.request.url.includes('/assets/conveyor-sorter-') ||
    event.request.url.includes('/assets/sst-solitaire-') ||
    event.request.url.includes('/assets/pinball-') ||
    event.request.url.includes('/assets/sst-hangman-') ||
    event.request.url.includes('/assets/candy-drop-') ||
    event.request.url.includes('/assets/bomberman-') ||
    event.request.url.includes('/assets/moisture-monster-') ||
    event.request.url.includes('/assets/contamination-the-final-war-') ||
    event.request.url.includes('/assets/bio-verdict-') ||
    event.request.url.includes('/assets/the-mixing-crew-') ||
    event.request.url.includes('/assets/jet-set-go-scripts/') ||
    event.request.url.includes('/assets/shared/')
  ) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  // Standard runtime fetch handler
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
