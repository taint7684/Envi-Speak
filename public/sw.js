const CACHE_NAME = "envi-speak-shell-v9";
const APP_ROUTES = [
  "/",
  "/reflex",
  "/practice",
  "/reading",
  "/flashcards",
  "/drill",
  "/conversation",
  "/picture-talk",
  "/shadowing",
  "/milestones",
  "/progress",
  "/settings",
  "/onboarding",
  "/manifest.webmanifest",
  "/icon.svg",
];
const SHADOWING_AUDIO = [
  "morning", "family", "friends", "work", "hobby", "food", "home",
  "relationships", "health", "travel", "shopping", "plans",
].map((id) => `/shadowing/${id}.wav`);

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll([...APP_ROUTES, ...SHADOWING_AUDIO]);
  const pages = await Promise.all(APP_ROUTES.map(async (path) => {
    const page = await cache.match(path);
    return page?.headers.get("Content-Type")?.includes("text/html") ? page.text() : "";
  }));
  const assets = new Set(pages.flatMap((html) =>
    [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((match) => match[1]),
  ));
  await cache.addAll([...assets]);
}

async function shadowingAudio(request) {
  const url = new URL(request.url);
  const cache = await caches.open(CACHE_NAME);
  let cached = await cache.match(url.pathname);
  if (!cached) {
    const response = await fetch(url.pathname);
    if (!response.ok) return response;
    await cache.put(url.pathname, response.clone());
    cached = response;
  }
  const range = request.headers.get("Range");
  if (!range) return cached;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const bytes = await cached.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/wav",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    precache().then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("envi-speak-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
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
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/data/batch")) return;
  if (SHADOWING_AUDIO.includes(url.pathname) || /^\/shadowing\/companion-\d{3}\.wav$/.test(url.pathname)) {
    event.respondWith(shadowingAudio(request));
    return;
  }

  if (request.mode === "navigate") {
    const path = url.pathname.replace(/\/$/, "") || "/";
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(path, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(path)) ?? (await cache.match("/"));
        }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
