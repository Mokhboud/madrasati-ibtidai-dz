/* RekazEdu «تحدي المعرفة» — offline service worker.
   VERSION is written by build_pwa.py from a hash of the files, so every new build is detected as an update. */
const VERSION = "edc90386695b";
const CACHE = "rekazedu-" + VERSION;
const SHELL = ["./index.html", "./manifest.json", "./privacy-policy.html", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-512-maskable.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  // {cache:"reload"} bypasses the HTTP cache so the new version is really downloaded
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))));
  // no skipWaiting here: an update waits until the child presses «تحديث الآن» (or every tab is closed)
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rekazedu-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // other sites (e.g. the central server): network only, never cached
  if (url.pathname.indexOf("/api/") >= 0) return;              // a server on the same site: account data is never cached
  // the folder address (…/madrasati-ibtidai-dz/ or ?source=pwa) is the same page as index.html
  const key = url.pathname.endsWith("/") ? new URL("index.html", url).href : req;
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(key, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;                                   // offline-first: instant start, no network needed
        return fetch(req).then((res) => {
          if (res && res.ok && res.type === "basic") cache.put(key, res.clone());
          return res;
        }).catch(() => (req.mode === "navigate" ? cache.match(new URL("index.html", url).href) : Response.error()));
      })
    )
  );
});
