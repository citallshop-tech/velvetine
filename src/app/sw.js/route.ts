import { NextResponse } from "next/server";

// FLYTTAD HIT 2026-12-23 - sw.js låg tidigare som en vanlig statisk fil i
// public/, men Vercels edge-cache levererade ibland en cachead
// Brotli-komprimerad kopia (content-encoding: br, x-vercel-cache: HIT) som
// webbläsarens riktiga navigator.serviceWorker.register()-anrop inte kunde
// hantera - trots att en vanlig fetch() fungerade perfekt (det är därför
// detta inte syntes förrän vi testade registreringen direkt, inte bara
// fetch). Genom att servera filen via en route handler styr vi
// cache-headrarna helt själva och undviker den trasiga edge-cachen.

export const dynamic = "force-dynamic";

const SW_SOURCE = `// Bump this on every deploy where cached assets should be invalidated.
const CACHE_VERSION = "velvetine-v1";
const STATIC_CACHE = \`\${CACHE_VERSION}-static\`;

const PRECACHE_URLS = [
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("velvetine-") && key !== STATIC_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Static, content-hashed build assets: safe to cache aggressively.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // Page navigations: always prefer a live network response (this app is
  // session- and database-driven, so a stale cached page would show wrong
  // data) - only fall back to the offline page if the network is
  // genuinely unavailable. Never cache-first here.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline.html"))
    );
    return;
  }

  // Everything else (API calls, RSC payloads) - network only, no caching.
  // Serving stale API/auth data offline would be actively misleading.
});

self.addEventListener("push", (event) => {
  let data = { title: "Velvetine", body: "", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Non-JSON payload - fall back to the defaults above rather than crash.
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: data.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
`;

export async function GET() {
  return new NextResponse(SW_SOURCE, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
