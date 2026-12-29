/* Service Worker for Fantasy Cricket Mobile Push Notifications */
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: '🔥 20 Mins Left — Build Your Fantasy XI!',
    body: 'Toss is done! Open the app now and pick your 11 players before match start.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: 'match-toss-20m',
    renotify: true,
    requireInteraction: true,
    vibrate: [140, 60, 140, 60, 220],
    data: { url: '/?tab=builder' },
    actions: [
      { action: 'build', title: 'Build My XI' },
      { action: 'dismiss', title: 'Later' }
    ]
  };

  if (event.data) {
    try {
      const incoming = event.data.json();
      payload = { ...payload, ...incoming };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icon-192.svg',
      badge: payload.badge || '/icon-192.svg',
      tag: payload.tag || 'match-toss-20m',
      renotify: payload.renotify !== false,
      requireInteraction: payload.requireInteraction !== false,
      vibrate: payload.vibrate || [140, 60, 140, 60, 220],
      data: payload.data || { url: '/?tab=builder' },
      actions: payload.actions || [
        { action: 'build', title: 'Build My XI' },
        { action: 'dismiss', title: 'Later' }
      ]
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const targetUrl = (event.notification.data && event.notification.data.url) || '/?tab=builder';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if (client.navigate) {
            return client.navigate(targetUrl).catch(() => client);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
