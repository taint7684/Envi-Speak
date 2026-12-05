"use client";

import { useEffect } from "react";

function isEnviWorker(worker: ServiceWorker | null | undefined) {
  return Boolean(worker && new URL(worker.scriptURL).pathname === "/sw.js");
}

async function clearDevelopmentWorker() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const controlled = isEnviWorker(navigator.serviceWorker.controller);
  const removed = registration &&
    [registration.active, registration.waiting, registration.installing].some(isEnviWorker) &&
    await registration.unregister();

  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("envi-speak-shell-")).map((key) => caches.delete(key)));
  }

  if (removed && controlled) window.location.reload();
}

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const setup = process.env.NODE_ENV === "development"
      ? clearDevelopmentWorker()
      : navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    void setup
      .catch((error: unknown) => {
        console.error("Service worker registration failed.", error);
      });
  }, []);

  return null;
}
