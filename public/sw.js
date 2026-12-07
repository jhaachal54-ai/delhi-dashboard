// Offline support. Pages and API data: network first (live data and dev HMR are
// never staled), cached on success, served from cache when the network is
// unreachable (e.g. in a metro tunnel). Hashed build assets under /_next/static
// never change, so they're served cache-first. The planner's core pages and
// the bus route index are precached on install so they work offline even
// before they've been visited.
const CACHE = "netra-v2";
const PRECACHE = [
  "/",
  "/home",
  "/transport",
  "/plans",
  "/api/bus-route",
  "/api/bus-route?summary=1",
  "/manifest.json",
  "/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      // one failing URL must not abort the whole install
      .then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch external hosts
  if (url.pathname.startsWith("/_next/webpack-hmr")) return;

  // Dev builds reuse chunk URLs, so only trust cache-first in production.
  const dev = ["localhost", "127.0.0.1", "[::1]"].includes(self.location.hostname);
  if (!dev && url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE).then((c) => c.put(req, clone));
            }
            return res;
          })
      )
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreVary: true });
        if (cached) return cached;
        // An unvisited page while offline: fall back to the cached planner.
        if (req.mode === "navigate") {
          const home = await caches.match("/home");
          if (home) return home;
        }
        return new Response(JSON.stringify({ error: "offline" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        });
      })
  );
});

// ─── AQI alert pushes ────────────────────────────────────────────────────────
self.addEventListener("push", (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    /* non-JSON payload */
  }
  const title = data.title || "NETRA — Delhi update";
  e.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/netra-256.png",
      badge: "/netra-256.png",
      data: { url: data.url || "/today" },
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/today";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
