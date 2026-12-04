/* Baby Kid — service worker
   Network-first: visitors always get the latest site when online,
   and the cached copy is used only when offline. */

const CACHE_NAME = "baby-kid-v6";

const CORE_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./gallery.html",
    "./manifest.json",
    "./assets/logo-web.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_FILES))
    );
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(names =>
            Promise.all(
                names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;
    if (new URL(request.url).origin !== self.location.origin) return;

    event.respondWith(
        fetch(request, { cache: "no-cache" })
            .then(response => {
                if (response && response.status === 200) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
                }
                return response;
            })
            .catch(() =>
                caches.match(request).then(cached => cached || caches.match("./index.html"))
            )
    );
});
