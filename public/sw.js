const CACHE_VERSION = "rassa-jala-v1";
const CACHE_PREFIX = "rassa-jala-";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.add(OFFLINE_URL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function canHandle(request, url) {
  if (request.method !== "GET") return false;
  if (request.headers.has("Authorization")) return false;
  if (url.origin !== self.location.origin) return false;
  if (url.hostname.toLowerCase().includes("supabase")) return false;

  const path = url.pathname;
  if (path.startsWith("/auth/") || path.startsWith("/api/")) return false;
  if (path.startsWith("/supabase/")) return false;
  return true;
}

function isStaticAsset(path) {
  if (path.startsWith("/_next/static/")) return true;
  return /\.(?:css|js|mjs|json|webmanifest|svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?|ttf|otf|map)$/i.test(
    path,
  );
}

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE_VERSION);
    const offline = await cache.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response("Sin conexión", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return new Response("Recurso no disponible sin conexión", {
      status: 504,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (!canHandle(request, url)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirstAsset(request));
  }
});
