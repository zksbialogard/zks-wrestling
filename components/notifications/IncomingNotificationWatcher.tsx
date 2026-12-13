"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { fetchNotifications, type NotificationItem } from "@/lib/notifications-client";
import { incomingUnreadIds } from "@/lib/club-notifications";
import { playNotificationSound, unlockNotificationSound } from "@/lib/notification-sound";
import { canAccessPanel } from "@/lib/user-roles";

const POLL_MS = 20000;

export default function IncomingNotificationWatcher() {
  const router = useRouter();
  const { user, profile, ready, loadingProfile } = useAuth();
  const seenIds = useRef<string[] | null>(null);
  const phoneAlertAt = useRef(0);

  useEffect(() => {
    function unlock() {
      unlockNotificationSound();
    }

    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    function onPushMessage(event: MessageEvent) {
      const data = event.data as { type?: string; title?: string; body?: string; url?: string } | null;

      if (data?.type !== "zks-notification" || document.visibilityState !== "visible") {
        return;
      }

      phoneAlertAt.current = Date.now();
      playNotificationSound();
      toast(data.title || "Nowe powiadomienie", {
        description: data.body,
        duration: 8000,
        action: {
          label: "Otwórz",
          onClick: () => router.push(data.url || "/powiadomienia"),
        },
      });
    }

    navigator.serviceWorker.addEventListener("message", onPushMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onPushMessage);
  }, [router]);

  useEffect(() => {
    if (!ready || loadingProfile || !user || !canAccessPanel(profile?.rola)) {
      seenIds.current = null;
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const result = await fetchNotifications();
        if (cancelled) {
          return;
        }

        const unread = result.notifications.filter((item) => !item.read_at);
        const ids = unread.map((item) => item.id);

        if (seenIds.current === null) {
          seenIds.current = ids;
          return;
        }

        const freshIds = incomingUnreadIds(seenIds.current, ids);
        seenIds.current = Array.from(new Set([...seenIds.current, ...ids]));

        if (freshIds.length === 0) {
          return;
        }

        if (Date.now() - phoneAlertAt.current < 25000) {
          return;
        }

        playNotificationSound();
        announce(unread.filter((item) => freshIds.includes(item.id)));
      } catch {
        // kolejna próba przy następnym odświeżeniu
      }
    }

    function announce(items: NotificationItem[]) {
      const newest = items[0];
      if (!newest) {
        return;
      }

      toast(items.length > 1 ? `${items.length} nowe powiadomienia` : newest.title, {
        description: items.length > 1 ? newest.title : newest.body,
        duration: 8000,
        action: {
          label: "Otwórz",
          onClick: () => router.push(newest.link || "/powiadomienia"),
        },
      });
    }

    void load();
    const interval = window.setInterval(load, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void load();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready, loadingProfile, user, profile?.rola, router]);

  return null;
}
