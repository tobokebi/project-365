const CACHE_PREFIX = "project-365-static-";
const CACHE_NAME = `${CACHE_PREFIX}v3`;
const OFFLINE_URL = "/offline.html";
const NAVIGATION_TIMEOUT_MS = 10000;
const APP_ROUTES = new Set([
  "/dashboard",
  "/habits",
  "/journal",
  "/resolutions",
  "/calendar",
  "/analytics",
  "/reviews",
]);
const APP_ASSETS = [
  OFFLINE_URL,
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API or auth responses. Workspace HTML is an account-neutral
  // client shell; private workspace data is loaded separately from Supabase
  // and stored only in account-scoped IndexedDB by the application.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
      const cache = await caches.open(CACHE_NAME);
      const shellRequest = new Request(`${url.origin}${url.pathname}`);

      try {
        const response = await fetch(request, { signal: controller.signal });
        const contentType = response.headers.get("content-type") || "";
        if (response.ok && APP_ROUTES.has(url.pathname) && contentType.includes("text/html")) {
          await cache.put(shellRequest, response.clone());
        }
        return response;
      } catch {
        if (APP_ROUTES.has(url.pathname)) {
          const cachedShell = await cache.match(shellRequest, { ignoreVary: true });
          if (cachedShell) return cachedShell;
        }
        return (await cache.match(OFFLINE_URL)) || Response.error();
      } finally {
        clearTimeout(timeout);
      }
    })());
    return;
  }

  // Cache immutable Next.js build assets and the small public PWA shell only.
  const isBuildAsset = url.pathname.startsWith("/_next/static/");
  const isPwaAsset = APP_ASSETS.includes(url.pathname);
  if (!isBuildAsset && !isPwaAsset) return;

  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    })
  );
});
