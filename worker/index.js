import { clientsClaim } from "workbox-core";
import { precacheAndRoute } from "workbox-precaching";

import { buildDisplayedPush } from "../lib/push-notification-display.js";

clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  const displayed = buildDisplayedPush(payload);

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(displayed.title, displayed.options);

      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      await Promise.all(
        windows.map((client) =>
          client.postMessage({
            type: "zks-notification",
            title: displayed.title,
            body: displayed.options.body,
            url: displayed.options.data.url,
          })
        )
      );

      if (navigator.setAppBadge) {
        try {
          await navigator.setAppBadge();
        } catch {
          // ikona bez licznika i tak zostaje na liście powiadomień
        }
      }
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || "/powiadomienia";
  const absoluteUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    (async () => {
      if (navigator.clearAppBadge) {
        try {
          await navigator.clearAppBadge();
        } catch {
          // licznik na ikonie jest dodatkowy
        }
      }

      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const existing = windows.find((client) => "focus" in client);

      if (existing) {
        await existing.focus();
        if ("navigate" in existing) {
          await existing.navigate(absoluteUrl);
        }
        return;
      }

      await self.clients.openWindow(absoluteUrl);
    })()
  );
});
