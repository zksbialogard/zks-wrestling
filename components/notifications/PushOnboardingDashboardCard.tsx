"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BellRing } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { PushOnboardingStatusBadge } from "@/components/notifications/PushOnboardingParts";
import { ensureWebPushSubscription, subscribeToWebPush } from "@/lib/push-client";
import {
  pushOnboardingDescription,
  pushOnboardingHeadline,
  resolvePushOnboardingState,
  type PushOnboardingState,
} from "@/lib/push-onboarding-state";

type Props = {
  role?: "rodzic" | "zawodnik";
};

export default function PushOnboardingDashboardCard({ role = "rodzic" }: Props) {
  const { user, ready, loadingProfile } = useAuth();
  const [state, setState] = useState<PushOnboardingState | null>(null);
  const [loading, setLoading] = useState(true);
  const [enabling, setEnabling] = useState(false);

  const refresh = useCallback(async () => {
    const next = await resolvePushOnboardingState();
    setState(next);
  }, []);

  useEffect(() => {
    if (!ready || loadingProfile || !user) {
      return;
    }

    async function init() {
      setLoading(true);

      try {
        await ensureWebPushSubscription();
        await refresh();
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [ready, loadingProfile, user, refresh]);

  if (loading || !state || state.status === "ready") {
    return null;
  }

  async function enableOnPhone() {
    try {
      setEnabling(true);
      await subscribeToWebPush();
      await refresh();
      toast.success("Powiadomienia na telefon są włączone.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się włączyć powiadomień.");
    } finally {
      setEnabling(false);
    }
  }

  const canEnableHere = state.status === "needs_permission" || state.status === "needs_sync";

  return (
    <section className="zks-card zks-card-pad border-amber-500/40 bg-amber-500/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-200">
              Ważne na telefonie
            </p>
            <PushOnboardingStatusBadge status={state.status} />
          </div>
          <p className="mt-2 font-[family-name:var(--font-heading)] text-lg font-bold text-white">
            {pushOnboardingHeadline(state.status)}
          </p>
          <p className="mt-1 text-sm text-zks-text-muted">
            {pushOnboardingDescription(state.status, role)}
          </p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10">
          <BellRing className="h-5 w-5 text-amber-300" />
        </div>
      </div>
      {canEnableHere ? (
        <button
          type="button"
          disabled={enabling}
          onClick={() => void enableOnPhone()}
          className="zks-btn-primary mt-4 min-h-[44px] px-4 py-2 text-sm disabled:opacity-60"
        >
          {enabling ? "Włączanie..." : "Włącz na telefonie"}
        </button>
      ) : (
        <Link href="/pobierz" className="mt-4 inline-flex text-sm text-zks-gold-bright">
          Jak dodać aplikację na telefon
        </Link>
      )}
    </section>
  );
}
