// Bản cũ của website từng đăng ký service worker ở đường dẫn này. File này tự gỡ nó khỏi trình duyệt khách cũ.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* bỏ qua */ }
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) c.navigate(c.url);
  })());
});
self.addEventListener('fetch', () => {});
