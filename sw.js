const CACHE = "meus-treinos-v3";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/exercises/press.png",
  "./assets/exercises/fly.png",
  "./assets/exercises/pullover.png",
  "./assets/exercises/triceps.png",
  "./assets/exercises/extension.png",
  "./assets/exercises/pulldown.png",
  "./assets/exercises/row.png",
  "./assets/exercises/curl.png",
  "./assets/exercises/legpress.png",
  "./assets/exercises/knee.png",
  "./assets/exercises/thigh.png",
  "./assets/exercises/calf.png",
  "./assets/exercises/raise.png",
  "./assets/exercises/facepull.png",
  "./assets/exercises/core.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(event.request, response.clone());
      }
      return response;
    } catch {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === "navigate") return caches.match("./index.html");
      return Response.error();
    }
  })());
});
