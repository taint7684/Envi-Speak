self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith("envi-speak-")).map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener("push", (event) => {
  let kind;
  try { kind = event.data?.json()?.kind; } catch { return; }
  if (kind === "daily-practice") {
    event.waitUntil(self.registration.showNotification("EnVi Speak", {
      body: "30 giây voice note thôi",
      tag: "daily-practice",
      data: "/drill",
    }));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.notification.data === "/drill") event.waitUntil(self.clients.openWindow("/drill"));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode !== "navigate" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(
    '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>EnVi Speak</title><main><h1>Đang chờ kết nối mạng</h1><p>Bật lại mạng rồi tải lại trang để tiếp tục học.</p><a href="">Tải lại trang</a></main></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  )));
});
