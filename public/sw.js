self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {
    title: "LabAdmin",
    body: "Tenés una nueva notificación",
    url: "/notificaciones",
    tag: "labadmin",
    type: "INFO",
  };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    try {
      data.body = event.data ? event.data.text() : data.body;
    } catch {
      /* ignore */
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "LabAdmin", {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-72.png",
      tag: data.tag || "labadmin",
      renotify: true,
      requireInteraction: data.type === "DANGER" || data.type === "WARNING",
      data: { url: data.url || "/notificaciones" },
      vibrate: [120, 60, 120],
      actions: [
        { action: "open", title: "Abrir" },
        { action: "dismiss", title: "Cerrar" },
      ],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;
  const targetUrl = (event.notification.data && event.notification.data.url) || "/notificaciones";
  const absoluteUrl = new URL(targetUrl, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(absoluteUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(absoluteUrl);
    })
  );
});
