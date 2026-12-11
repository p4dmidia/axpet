// AXPET PWA Service Worker — leve e compatível com dados dinâmicos em tempo real
const SW_VERSION = "axpet-pwa-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Network-first pass-through para garantir dados reais sempre atualizados do Supabase
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

void SW_VERSION;
