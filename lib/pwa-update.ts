const UPDATE_CHECK_INTERVAL_MS = 2 * 60 * 1000;

let pendingUserReload = false;

export function shouldOfferAppRefresh(
  runningVersion: string | undefined,
  serverVersion: string | undefined
) {
  const running = runningVersion?.trim() || "";
  const server = serverVersion?.trim() || "";

  if (!running || !server || running === "dev" || server === "dev") {
    return false;
  }

  return running !== server;
}

function runningAppVersion() {
  return process.env.NEXT_PUBLIC_APP_VERSION || "dev";
}

function isServiceWorkerSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator;
}

function notifyIfUpdateReady(
  registration: ServiceWorkerRegistration,
  onUpdate: () => void
) {
  if (registration.waiting && navigator.serviceWorker.controller) {
    onUpdate();
  }
}

function watchInstallingWorker(
  registration: ServiceWorkerRegistration,
  onUpdate: () => void
) {
  const newWorker = registration.installing;
  if (!newWorker) return;

  newWorker.addEventListener("statechange", () => {
    if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
      onUpdate();
    }
  });
}

async function currentRegistration() {
  if (!isServiceWorkerSupported()) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

async function refreshServiceWorker(onUpdate: () => void) {
  const registration = await currentRegistration();
  if (!registration) return null;

  try {
    await registration.update();
  } catch {
    // worker, który już czeka, nadal da się włączyć
  }

  notifyIfUpdateReady(registration, onUpdate);
  return registration;
}

async function checkPublishedVersion(onUpdate: () => void) {
  try {
    const response = await fetch("/api/app-version", { cache: "no-store" });
    if (!response.ok) return;

    const payload = (await response.json()) as { version?: string };
    if (!shouldOfferAppRefresh(runningAppVersion(), payload.version)) return;

    onUpdate();
    await refreshServiceWorker(onUpdate);
  } catch {
    // brak sieci nie chowa już pokazanego paska
  }
}

function waitUntilInstalled(worker: ServiceWorker) {
  if (worker.state === "installed" || worker.state === "activated") {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    const onStateChange = () => {
      if (
        worker.state === "installed" ||
        worker.state === "activated" ||
        worker.state === "redundant"
      ) {
        worker.removeEventListener("statechange", onStateChange);
        resolve();
      }
    };

    worker.addEventListener("statechange", onStateChange);
  });
}

export function activatePwaUpdate(): void {
  pendingUserReload = true;

  if (!isServiceWorkerSupported()) {
    window.location.reload();
    return;
  }

  void (async () => {
    const registration = await refreshServiceWorker(() => {});
    const installing = registration?.installing;

    if (installing) {
      await waitUntilInstalled(installing);
    }

    const waiting = (await currentRegistration())?.waiting;
    if (waiting) {
      waiting.postMessage({ type: "SKIP_WAITING" });
      return;
    }

    window.location.reload();
  })();
}

export function subscribeToPwaUpdates(onUpdate: () => void): () => void {
  const disposers: Array<() => void> = [];

  const checkForUpdates = () => {
    void checkPublishedVersion(onUpdate);
    void refreshServiceWorker(onUpdate);
  };

  checkForUpdates();

  const intervalId = window.setInterval(checkForUpdates, UPDATE_CHECK_INTERVAL_MS);
  disposers.push(() => window.clearInterval(intervalId));

  const onVisible = () => {
    if (document.visibilityState === "visible") {
      checkForUpdates();
    }
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", checkForUpdates);
  window.addEventListener("pageshow", checkForUpdates);
  disposers.push(() => {
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", checkForUpdates);
    window.removeEventListener("pageshow", checkForUpdates);
  });

  if (isServiceWorkerSupported()) {
    void navigator.serviceWorker.ready.then((registration) => {
      notifyIfUpdateReady(registration, onUpdate);
      registration.addEventListener("updatefound", () => {
        watchInstallingWorker(registration, onUpdate);
      });
    });

    const onControllerChange = () => {
      if (!pendingUserReload) return;
      pendingUserReload = false;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    disposers.push(() =>
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange)
    );
  }

  return () => {
    disposers.forEach((dispose) => dispose());
  };
}
