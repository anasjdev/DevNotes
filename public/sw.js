const CACHE = "devnotes-v3";
const APP_ROOT = new URL("./", self.location).href;
const APP_SHELL = [
  APP_ROOT,
  new URL("./index.html", APP_ROOT).href,
  new URL("./manifest.webmanifest", APP_ROOT).href,
  new URL("./icon-192.png", APP_ROOT).href,
  new URL("./icon-512.png", APP_ROOT).href,
  new URL("./maskable-512.png", APP_ROOT).href,
  new URL("./apple-touch-icon.png", APP_ROOT).href,
  new URL("./favicon-32.png", APP_ROOT).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
