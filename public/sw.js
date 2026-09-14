// Service Worker for Rare Dreams Web Push Notifications
// Operates in the background even if the browser or PWA is closed (Android / Desktop)

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Native Web Push Event
self.addEventListener('push', (event) => {
  let data = {
    title: 'Rare Dreams',
    body: 'আপনার নতুন নোটিফিকেশন এসেছে!',
    icon: '/pwa-192x192.png',
    badge: '/favicon-32x32.png',
    url: '/admin/orders',
    tag: 'rd-notif-' + Date.now()
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const notificationOptions = {
    body: data.body,
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/favicon-32x32.png',
    image: data.image || undefined,
    data: {
      url: data.url || '/admin/orders',
      orderId: data.orderId || ''
    },
    // Standard OS Sound & Vibration parameters
    silent: false,
    vibrate: [300, 100, 300, 100, 300],
    requireInteraction: true,
    tag: data.tag || ('order_' + (data.orderId || Date.now())),
    renotify: true
  };

  event.waitUntil(
    self.registration.showNotification(data.title, notificationOptions)
  );
});

// Handle Notification Click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/admin/orders';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If a window is already open, focus it and navigate
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          if ('navigate' in client) {
            client.navigate(targetUrl);
          }
          return client.focus();
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
