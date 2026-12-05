const CACHE_NAME = 'backgammon-trainer-version-2.0.3-tutor2';
const urlsToCache = [
    './',
    './index.html',
    './fr.html',
    './es.html',
    './de.html',
    './tr.html',
    './style.css?203',
    './manifest.json',
    './mbt.js?203',
    './tutor.js?203',
    './favicon.png?92',
    './graphics.js?203',
    './html2canvas.min.js',
    './gnubg.wasm',
    './gnubg.js?92',
    './gnubg.data',
    './icons/icon-192x192.png',
    './icons/icon-512x512.png',
    './icons/icon-512x512-maskable.png',
    './icons/screenshot-mobile.png',
    './icons/screenshot-desktop.png',
    './icons/JVT_C8EIgo.woff2',
    './icons/JVT_C8H4godlU.woff2',
    './icons/JVT_C8HogodlU.woff2'
];

// 1. Installation : Mise en cache forcée depuis le serveur (sans cache réseau du navigateur)
self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            const requestsWithNoCache = urlsToCache.map(url => new Request(url, { cache: 'reload' }));
            return cache.addAll(requestsWithNoCache);
        })
    );
});

// 2. Activation : Nettoyage et envoi des signaux de mise à jour
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            const isUpdate = keys.length > 0 && keys.some(key => key !== CACHE_NAME);
            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key); 
                    }
                })
            ).then(() => {
                if (isUpdate) {
                    return self.clients.claim().then(() => {
                        return self.clients.matchAll({ type: 'window' }).then(clients => {
                            clients.forEach(client => {
                                client.postMessage({ type: 'SW_VERSION_UPDATED' });
                            });
                        });
                    });
                }
            });
        })
    );
});

// 3. Récupération des fichiers (Stratégie Cache-First)
self.addEventListener('fetch', event => {
    if (event.request.url.includes('goatcounter') || event.request.url.includes('gc.zgo.at')) return;
    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(event.request);
        })
    );
});
