"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";

import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type NotificationItem,
} from "@/lib/notifications-client";
import { useAuth } from "@/components/auth/AuthProvider";

export default function UnreadClubAlerts() {
  const router = useRouter();
  const { user, ready, loadingProfile } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!ready || loadingProfile || !user) {
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const result = await fetchNotifications();
        if (!cancelled) {
          setNotifications(result.notifications.filter((item) => !item.read_at));
        }
      } catch {
        if (!cancelled) {
          setNotifications([]);
        }
      }
    }

    void load();
    const interval = window.setInterval(load, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [ready, loadingProfile, user]);

  if (notifications.length === 0) {
    return null;
  }

  async function markRead(item: NotificationItem) {
    try {
      await markNotificationAsRead(item.id);
      setNotifications((prev) => prev.filter((entry) => entry.id !== item.id));
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Nie udało się oznaczyć powiadomienia."
      );
      return false;
    }
  }

  async function openAlert(item: NotificationItem) {
    const marked = await markRead(item);
    if (marked && item.link) {
      router.push(item.link);
    }
  }

  async function markAll() {
    try {
      setMarkingAll(true);
      await markAllNotificationsAsRead();
      setNotifications([]);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Nie udało się oznaczyć powiadomień."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          Powiadomienie
        </h2>
        <button
          type="button"
          disabled={markingAll}
          onClick={markAll}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-zks-gold-bright disabled:opacity-60"
        >
          <CheckCheck className="h-4 w-4" />
          Oznacz przeczytane
        </button>
      </div>
      {notifications.map((item) => (
        <article
          key={item.id}
          className="zks-card zks-card-pad border-amber-400/50 bg-amber-500/10"
        >
          <h3 className="font-[family-name:var(--font-heading)] text-xl font-bold text-white">
            {item.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-zks-text">{item.body}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {item.link ? (
              <button
                type="button"
                onClick={() => openAlert(item)}
                className="zks-btn-primary min-h-[44px] px-4 py-2 text-sm"
              >
                Otwórz
              </button>
            ) : (
              <button
                type="button"
                onClick={() => markRead(item)}
                className="zks-btn-primary min-h-[44px] px-4 py-2 text-sm"
              >
                Przeczytane
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
