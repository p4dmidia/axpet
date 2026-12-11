// AXPET PWA Service Worker — leve e compatível com dados dinâmicos em tempo real
const SW_VERSION = "axpet-pwa-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Intercepta apenas requisições GET da própria origem (nunca interfere em APIs externas/Supabase)
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  try {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;
  } catch {
    return;
  }
  event.respondWith(fetch(event.request));
});

void SW_VERSION;
