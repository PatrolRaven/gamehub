/* global clients */
const CACHE = "gamehub-public-library-v1";
const SHELLS = ["/library", "/favorites"];

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(clients.claim()));

async function warmShell(path) {
  const cache = await caches.open(CACHE);
  const shell = await fetch(path, { credentials: "omit", cache: "no-cache" });
  if (!shell.ok || !shell.headers.get("content-type")?.includes("text/html")) return;
  const html = await shell.clone().text();
  const assets = new Set();
  for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
    assets.add(match[1].replaceAll("&amp;", "&"));
  }
  if (!assets.size) return;
  await Promise.all([...assets].map(async (asset) => {
    if (!await cache.match(asset)) await cache.add(asset);
  }));
  await cache.put(path, shell);
}

self.addEventListener("message", (event) => {
  if (event.data === "cache-library") {
    event.waitUntil(Promise.allSettled(SHELLS.map(warmShell)));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && SHELLS.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () =>
      (await (await caches.open(CACHE)).match(url.pathname)) ?? Response.error(),
    ));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone()).catch(() => {});
      return response;
    }).catch(() => fetch(request)));
  }
});
