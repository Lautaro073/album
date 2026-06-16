self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const payload = event.data?.json() ?? {};
  const title = payload.title || "Nuestro album";
  const options = {
    body: payload.body || "Hay una actualizacion nueva para ver.",
    data: {
      url: payload.url || "/album?open=1",
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = new URL(event.notification.data?.url || "/album?open=1", self.location.origin);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const matchingClient = clients.find((client) => new URL(client.url).origin === url.origin);

      if (matchingClient) {
        matchingClient.focus();
        matchingClient.navigate(url.href);
        return;
      }

      return self.clients.openWindow(url.href);
    }),
  );
});
