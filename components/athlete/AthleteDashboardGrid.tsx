"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import { PanelLoadingState, PanelPage, PanelPageHeader } from "@/components/layout/PanelLayout";
import PushOnboardingDashboardCard from "@/components/notifications/PushOnboardingDashboardCard";
import UnreadClubAlerts from "@/components/notifications/UnreadClubAlerts";
import LatestResultCard from "@/components/results/LatestResultCard";
import { fetchEvents } from "@/lib/events";
import { formatEventDateRange, isEventStillListed } from "@/lib/event-utils";
import {
  formatSessionForUi,
  getNextTrainingSession,
  getTrainingGroupLabel,
  isTrainingGroupId,
} from "@/lib/training-groups";

export default function AthleteDashboardGrid() {
  const { profile, user, ready, loadingProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [nextEventTitle, setNextEventTitle] = useState<string | null>(null);
  const [nextEventWhen, setNextEventWhen] = useState<string | null>(null);
  const [nextEventHref, setNextEventHref] = useState("/panel-zawodnika/plan");
  const [nextTrainingLabel, setNextTrainingLabel] = useState<string | null>(null);

  const groupId = profile?.grupaTreningowa;

  useEffect(() => {
    if (!ready || loadingProfile || !user) {
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      try {
        setLoading(true);
        const events = await fetchEvents();
        const upcoming = events
          .filter((event) => isEventStillListed(event))
          .sort((a, b) => a.event_date.localeCompare(b.event_date));
        const next = upcoming[0];

        if (cancelled) return;

        setNextEventTitle(next?.title ?? null);
        setNextEventWhen(next ? formatEventDateRange(next.event_date, next.end_date) : null);
        setNextEventHref(next ? `/zawody/${next.id}` : "/panel-zawodnika/plan");

        if (groupId && isTrainingGroupId(groupId)) {
          const nextSession = getNextTrainingSession(groupId);
          setNextTrainingLabel(nextSession ? formatSessionForUi(nextSession) : null);
        } else {
          setNextTrainingLabel(null);
        }
      } catch {
        if (!cancelled) {
          setNextEventTitle(null);
          setNextEventWhen(null);
          setNextTrainingLabel(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [ready, loadingProfile, user, groupId]);

  const displayName = profile?.imie || "Zawodniku";
  const groupLabel =
    groupId && isTrainingGroupId(groupId) ? getTrainingGroupLabel(groupId) : "Uzupełnij grupę w profilu";

  return (
    <PanelPage>
      <PanelPageHeader
        title={`Witaj, ${displayName}!`}
        description="Najbliższy trening i zawody. Reszta jest w planie i w klubie."
      />

      <UnreadClubAlerts />
      <PushOnboardingDashboardCard role="zawodnik" />

      {loading ? (
        <PanelLoadingState label="Ładowanie podsumowania..." />
      ) : (
        <div className="flex flex-col gap-3">
          <LatestResultCard
            names={[`${profile?.imie || ""} ${profile?.nazwisko || ""}`.trim()]}
          />
          <Link
            href="/panel-zawodnika/plan"
            className="zks-card zks-card-pad block transition hover:border-zks-gold-mid/50"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-zks-gold-mid">
              Najbliższy trening
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-heading)] text-xl font-bold text-white">
              {nextTrainingLabel || "Brak treningu"}
            </h2>
            <p className="mt-1 text-sm text-zks-text-muted">{groupLabel}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm text-zks-gold-bright">
              Plan
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={nextEventHref}
            className="zks-card zks-card-pad block transition hover:border-zks-gold-mid/50"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-zks-gold-mid">
              Najbliższe zawody
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-heading)] text-xl font-bold text-white">
              {nextEventTitle || "Brak startów"}
            </h2>
            <p className="mt-1 text-sm text-zks-text-muted">
              {nextEventWhen || "Terminarz jest pusty."}
            </p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm text-zks-gold-bright">
              {nextEventTitle ? "Szczegóły" : "Plan"}
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      )}
    </PanelPage>
  );
}
