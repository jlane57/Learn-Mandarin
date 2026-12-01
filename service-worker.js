const CACHE_NAME = "learn-mandarin-v10";
const APP_SHELL = [
  "./",
  "./index.html",
  "./about.html",
  "./css/style.css",
  "./js/app.js",
  "./js/characters.js",
  "./js/practice.js",
  "./js/reader.js",
  "./js/scheduler.js",
  "./js/status.js",
  "./js/storage.js",
  "./js/study.js",
  "./js/tatoeba.js",
  "./js/tones.js",
  "./js/vocabulary.js",
  "./js/writing.js",
  "./data/vocab.json",
  "./data/characters.json",
  "./data/NOTICE.md",
  "./manifest.json",
  "./icons/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("learn-mandarin-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        event.waitUntil(
          caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())),
        );
      }
      return response;
    })),
  );
});
