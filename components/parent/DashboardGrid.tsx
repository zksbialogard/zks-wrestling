"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import { fetchEvents } from "@/lib/events";
import { formatEventDateRange, isEventStillListed } from "@/lib/event-utils";
import { loadChildrenForParent } from "@/lib/children-client";
import { db } from "@/lib/firebase";
import { fetchMyMembershipFees } from "@/lib/membership-fees-client";
import { MEMBERSHIP_FEE_START_MONTH } from "@/lib/membership-fee-types";
import { buildParentHomeRows, type ParentHomeEvent } from "@/lib/parent-home";
import { buildEveOfStartCard } from "@/lib/eve-of-start";
import { dateKeyInWarsaw } from "@/lib/date-utils";
import {
  buildParentTrainingOverview,
  type ParentChild,
  type ParentTrainingOverview,
} from "@/lib/parent-training-summary";
import { fetchMyRegistrations } from "@/lib/registrations-client";
import type { RegistrationItem } from "@/lib/registrations-client";
import { fetchTrainingExceptions } from "@/lib/training-exceptions-client";
import type { TrainingException } from "@/lib/training-exceptions-db";
import { isTrainingGroupId, type TrainingGroupId } from "@/lib/training-groups";

import PushOnboardingDashboardCard from "@/components/notifications/PushOnboardingDashboardCard";
import UnreadClubAlerts from "@/components/notifications/UnreadClubAlerts";
import LatestResultCard from "@/components/results/LatestResultCard";
import EveOfStartCard from "@/components/parent/EveOfStartCard";
import { PanelLoadingState, PanelPage, PanelPageHeader } from "@/components/layout/PanelLayout";

type DashboardStats = {
  unpaidMembershipFees: number;
  nextEvent: ParentHomeEvent | null;
};

function getWeekStartDate(): string {
  const monday = new Date();
  const day = monday.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  monday.setDate(monday.getDate() + diff);
  return monday.toISOString().slice(0, 10);
}

export default function DashboardGrid() {
  const { profile, user, ready, loadingProfile } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    unpaidMembershipFees: 0,
    nextEvent: null,
  });
  const [trainingOverview, setTrainingOverview] = useState<ParentTrainingOverview | null>(null);
  const [childNames, setChildNames] = useState<string[]>([]);
  const [eveCard, setEveCard] = useState<ReturnType<typeof buildEveOfStartCard>>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || loadingProfile || !user) {
      return;
    }

    loadStats();
  }, [ready, loadingProfile, user]);

  async function loadStats() {
    if (!user) {
      return;
    }

    const parentUid = user.uid;

    try {
      setLoading(true);

      const childrenSnapshot = await loadChildrenForParent(db, parentUid);

      const children: ParentChild[] = childrenSnapshot.map((item) => ({
        id: item.id,
        imie: item.imie,
        nazwisko: item.nazwisko,
        grupaTreningowa: item.grupaTreningowa,
      }));

      const groupIds = Array.from(
        new Set(
          children
            .map((child) => child.grupaTreningowa)
            .filter((groupId): groupId is TrainingGroupId =>
              Boolean(groupId && isTrainingGroupId(groupId))
            )
        )
      );

      const fromDate = getWeekStartDate();

      const [events, membershipFees, registrations, ...exceptionLists] = await Promise.all([
        fetchEvents(),
        fetchMyMembershipFees(),
        fetchMyRegistrations().catch(() => [] as RegistrationItem[]),
        ...groupIds.map((groupId) => fetchTrainingExceptions(groupId, fromDate)),
      ]);

      const exceptionsByGroup = groupIds.reduce<
        Partial<Record<TrainingGroupId, TrainingException[]>>
      >((acc, groupId, index) => {
        acc[groupId] = exceptionLists[index] as TrainingException[];
        return acc;
      }, {});

      const upcoming = events
        .filter((event) => isEventStillListed(event))
        .sort((a, b) => a.event_date.localeCompare(b.event_date));

      const unpaidMembershipFees = membershipFees.filter(
        (fee) =>
          fee.period_month >= MEMBERSHIP_FEE_START_MONTH &&
          (fee.status === "due" || fee.status === "overdue")
      ).length;

      const next = upcoming[0] ?? null;
      const registeredNames = next
        ? registrations
            .filter(
              (item) => item.event_id === next.id && item.status !== "rejected"
            )
            .map((item) => `${item.child_name} ${item.child_surname}`)
        : [];

      setStats({
        unpaidMembershipFees,
        nextEvent: next
          ? {
              id: next.id,
              title: next.title,
              dateLabel: formatEventDateRange(next.event_date, next.end_date),
              registeredNames,
            }
          : null,
      });
      setTrainingOverview(buildParentTrainingOverview(children, exceptionsByGroup));
      setChildNames(children.map((child) => `${child.imie} ${child.nazwisko}`.trim()));
      setEveCard(
        buildEveOfStartCard({
          todayKey: dateKeyInWarsaw(),
          events: events.map((event) => ({
            id: event.id,
            title: event.title,
            event_date: event.event_date,
            location: event.location,
            notes: event.notes,
          })),
          registrations: registrations.map((item) => ({
            eventId: item.event_id,
            childName: `${item.child_name} ${item.child_surname}`.trim(),
            weight: item.child_weight,
            status: item.status,
          })),
        })
      );
    } catch {
      setStats({ unpaidMembershipFees: 0, nextEvent: null });
      setTrainingOverview(null);
      setChildNames([]);
      setEveCard(null);
    } finally {
      setLoading(false);
    }
  }

  const displayName = profile?.imie || "Rodzicu";
  const rows = buildParentHomeRows({
    training: trainingOverview,
    unpaidFeeCount: stats.unpaidMembershipFees,
    nextEvent: stats.nextEvent,
  });

  return (
    <PanelPage>
      <PanelPageHeader
        title={`Witaj, ${displayName}!`}
        description="Najbliższy trening, składka i zawody. Reszta jest w planie i w klubie."
      />

      <UnreadClubAlerts />
      <PushOnboardingDashboardCard role="rodzic" />

      {loading ? (
        <PanelLoadingState label="Ładowanie podsumowania..." />
      ) : (
        <div className="flex flex-col gap-3">
          <LatestResultCard names={childNames} />
          {eveCard ? <EveOfStartCard card={eveCard} /> : null}
          {rows.map((row) => (
            <Link
              key={row.id}
              href={row.href}
              className={`zks-card zks-card-pad flex flex-col gap-4 transition hover:border-zks-gold-mid/50 sm:flex-row sm:items-center sm:justify-between ${
                row.attention ? "border-zks-gold-bright/40 bg-zks-gold/5" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-zks-gold-mid">
                  {row.kicker}
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-heading)] text-xl font-bold text-white">
                  {row.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-zks-text-muted">{row.description}</p>
              </div>
              <span className="zks-btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm">
                {row.cta}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </PanelPage>
  );
}
