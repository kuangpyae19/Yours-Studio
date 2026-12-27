// Yours Studio PWA Service Worker — Lock Screen & Home Screen Web Push Notifications
// Note: Requires HTTPS in production and explicit user permission (iOS 16.4+ requires Add to Home Screen).

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Yours Studio',
    body: 'သင့်အတွက် အသိပေးချက်အသစ် ရှိပါသည်။',
    url: '/',
  };

  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: 'https://placehold.co/192x192/111827/f59e0b.png?text=YS',
      badge: 'https://placehold.co/96x96/111827/f59e0b.png?text=YS',
      vibrate: [150, 80, 150],
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
