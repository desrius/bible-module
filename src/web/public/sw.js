const SHELL = "imantas-bible-shell-v1";
const CONTENT = "imantas-bible-content-v1";
const approved = /^\/api\/translations(?:\/(?:eng_web|deu_l12)\/books(?:\/[A-Z0-9]{3}\/\d+)?)?$/;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    const response = await fetch("/");
    if (!response.ok) throw new Error("Unable to cache application");
    const manifest = await fetch("/precache.json");
    if (!manifest.ok) throw new Error("Unable to cache application assets");
    const assets = await manifest.json();
    if (!Array.isArray(assets) || !assets.every((asset) => typeof asset === "string" && /^\/assets\/[^/]+\.(?:js|css)$/.test(asset))) throw new Error("Invalid application asset manifest");
    await cache.put("/", response);
    await cache.addAll(assets);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("imantas-bible-") && name !== SHELL && name !== CONTENT).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") && !approved.test(url.pathname)) return;
  if (request.mode !== "navigate" && !url.pathname.startsWith("/assets/") && !approved.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(approved.test(url.pathname) ? CONTENT : SHELL);
    try {
      const response = await fetch(request);
      if (response.ok) {
        const clone = response.clone();
        const headers = new Headers(clone.headers);
        headers.set("x-bible-cached-at", String(Date.now()));
        await cache.put(request.mode === "navigate" ? "/" : request, new Response(clone.body, { status: clone.status, statusText: clone.statusText, headers }));
      } else if (approved.test(url.pathname)) {
        await cache.delete(request);
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request.mode === "navigate" ? "/" : request);
      if (cached && approved.test(url.pathname)) {
        const catalog = await cache.match("/api/translations");
        const checkedAt = Number(catalog?.headers.get("x-bible-cached-at") || 0);
        if (!catalog || Date.now() - checkedAt > 86400000) throw error;
        const translation = /^\/api\/translations\/([^/]+)/.exec(url.pathname)?.[1];
        if (translation) {
          const entries = await catalog.json();
          if (!Array.isArray(entries) || !entries.some((entry) => entry.id === translation && entry.license?.publicDomain === true)) throw error;
        }
      }
      if (cached) return cached;
      throw error;
    }
  })());
});
