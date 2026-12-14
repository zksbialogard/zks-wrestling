export function buildDisplayedPush(payload = {}, now = Date.now()) {
  const title = String(payload.title || "ZKS Białogard");
  const body = String(payload.body || "Nowe powiadomienie");
  const url = String(payload.url || "/powiadomienia");
  const id = payload.id
    ? String(payload.id)
    : `${now}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    title,
    options: {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      silent: false,
      vibrate: [200, 100, 200, 100, 300],
      tag: `zks-${id}`,
      renotify: true,
      timestamp: now,
      data: { url },
    },
  };
}
