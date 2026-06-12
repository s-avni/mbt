const CACHE_NAME = 'backgammon-trainer-version-1.9.8c';
const urlsToCache = [
    './',
    './index.html',
    './fr.html',
    './es.html',
    './de.html',
    './tr.html',
    './style.css?94',
    './manifest.json',
    './mbt.js?98c',
    './favicon.png?92',
    './graphics.js?98c',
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
    self.skipWaiting(); // Force le nouveau SW à s'activer immédiatement
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            // Force le navigateur à ignorer son propre cache HTTP pour récupérer le HTML tout neuf sur le serveur
            const requestsWithNoCache = urlsToCache.map(url => new Request(url, { cache: 'reload' }));
            return cache.addAll(requestsWithNoCache);
        })
    );
});

// 2. Activation : Nettoyage et envoi des signaux de mise à jour
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            // Détection : Si un autre cache existait déjà, c'est une MISE À JOUR
            const isUpdate = keys.length > 0 && keys.some(key => key !== CACHE_NAME);

            return Promise.all(
                keys.map(key => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key); // Suppression de l'ancien cache
                    }
                })
            ).then(() => {
                // SI C'EST UNE MISE À JOUR : On prend le contrôle immédiat et on ordonne le rechargement
                if (isUpdate) {
                    return self.clients.claim().then(() => {
                        return self.clients.matchAll({ type: 'window' }).then(clients => {
                            clients.forEach(client => {
                                // Signal unique destiné au Web classique et à l'APK Bubblewrap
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
