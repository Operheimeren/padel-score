// Service worker: offline support with stale-while-revalidate.
// Pages are served from cache and refreshed in the background, so a new
// version is used the next time the app is opened. No version number needed.
// Only Cache Storage is used; localStorage is never touched.
// Update ASSETS when files are added or renamed (not when they are edited).

const CACHE_NAME = 'padelscore';

const ASSETS = [
    './',
    'index.html',
    'no/',
    'no/index.html',
    'americano/',
    'americano/index.html',
    'no/americano/',
    'no/americano/index.html',
    'game.html',
    'manifest.webmanifest',
    'css/base.css',
    'css/styles.css',
    'css/stylesGame.css',
    'css/guide.css',
    'js/settings.js',
    'js/i18n.js',
    'js/state.js',
    'js/schedule.js',
    'js/script.js',
    'js/gamescript.js',
    'js/leaderboard.js',
    'pics/logo_circular.png',
    'pics/logo_transparent.png',
    'pics/icon-180.png',
    'pics/icon-192.png',
    'pics/icon-512.png',
    'pics/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// Fetch from the network, bypassing a stale HTTP cache, and store the result.
function fetchAndCache(request) {
    return fetch(request.url, { cache: 'no-cache' }).then((response) => {
        if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request.url, copy));
        }
        return response;
    });
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

    event.respondWith(
        caches.match(request.url, { ignoreSearch: true }).then((cached) => {
            const network = fetchAndCache(request);
            if (cached) {
                // Serve cached copy now; refresh in the background for next time.
                event.waitUntil(network.catch((e) => console.warn('Background refresh failed:', request.url, e)));
                return cached;
            }
            return network;
        })
    );
});
