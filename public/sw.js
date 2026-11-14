self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch {}
  const title = data.title || "Rádio Assembleia de Deus";
  const options = {
    body: data.body || "Confira as novidades da rádio.",
    icon: data.icon || "/logo-512.png",
    badge: data.badge || "/favicon.png",
    image: data.image || undefined,
    data: { url: data.url || "/" },
    tag: "radio-assembleia-" + Date.now(),
    renotify: true,
    silent: false,
    vibrate: [200, 100, 200],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
