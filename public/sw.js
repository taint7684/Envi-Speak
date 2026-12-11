const lessonDataCache = "envi-speak-lesson-data-v1";
const lessonDataPath = /^\/data\/(ngsl_vocab|batch(?:[1-9]|10)_from_pdf)\.json$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith("envi-speak-") && key !== lessonDataCache).map((key) => caches.delete(key)),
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
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET") return;
  if (!url.search && lessonDataPath.test(url.pathname)) {
    event.respondWith(loadLessonData(request));
    return;
  }
  if (request.mode !== "navigate") return;
  event.respondWith(fetch(request, { cache: "no-store" }).catch(() => new Response(
    '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>EnVi Speak</title><main><h1>Đang chờ kết nối mạng</h1><p>Bật lại mạng rồi tải lại trang để tiếp tục học.</p><a href="">Tải lại trang</a></main></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  )));
});

async function loadLessonData(request) {
  const cache = await caches.open(lessonDataCache).catch(() => null);
  try {
    const response = await fetch(request, { signal: AbortSignal.timeout(4000) });
    if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
      await cache?.put(request, response.clone()).catch(() => {});
    }
    if (response.status < 500) return response;
    const saved = await cache?.match(request);
    return saved ?? response;
  } catch (error) {
    const saved = await cache?.match(request);
    if (saved) return saved;
    throw error;
  }
}
