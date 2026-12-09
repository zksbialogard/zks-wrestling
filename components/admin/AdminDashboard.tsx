"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ClipboardList, Eye, Loader2, Trophy, UserRound, Users, Wallet } from "lucide-react";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import DailyVisitsHistory from "@/components/admin/DailyVisitsHistory";
import QuickActions from "@/components/admin/QuickActions";
import StatCard from "@/components/admin/StatCard";
import UpcomingEventsTable from "@/components/admin/UpcomingEventsTable";
import { PanelPage, PanelSection } from "@/components/layout/PanelLayout";
import { loadAdminClubRoster, type AdminRosterChild } from "@/lib/admin-roster-client";
import { fetchAdminDashboardStats } from "@/lib/admin-dashboard-client";
import type { AdminDashboardStats } from "@/lib/admin-dashboard";
import { parentDisplayName, type AdminParentItem } from "@/lib/parents-admin-client";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState<AdminRosterChild[]>([]);
  const [parents, setParents] = useState<AdminParentItem[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [data, roster] = await Promise.all([
          fetchAdminDashboardStats().catch(() => null),
          loadAdminClubRoster().catch(() => null),
        ]);
        setStats(data);
        setChildren(roster?.children ?? []);
        setParents(roster?.parents ?? []);
        if (!data && !roster) {
          throw new Error("Nie udało się wczytać panelu.");
        }
      } catch (error) {
        console.error(error);
        toast.error(
          error instanceof Error ? error.message : "Nie udało się wczytać dashboardu."
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const athleteSubtitle =
    stats && stats.athleteAccountCount > 0
      ? `${stats.athleteAccountCount} kont zawodnika w systemie`
      : "Profile dzieci w bazie klubu";

  return (
    <PanelPage>
      <AdminPageHeader
        title="Dashboard"
        description="Zarządzaj klubem, zawodami, aktualnościami i użytkownikami z poziomu aplikacji."
      />

      <div className="panel-grid-admin">
        <StatCard
          title="Zawodnicy"
          value={loading ? "—" : stats?.athleteCount ?? 0}
          subtitle={loading ? "Ładowanie..." : athleteSubtitle}
          icon={loading ? <Loader2 className="h-7 w-7 animate-spin" /> : <Users size={28} />}
        />
        <StatCard
          title="Rodzice"
          value={loading ? "—" : stats?.parentCount ?? 0}
          subtitle="Aktywne konta rodziców"
          icon={loading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UserRound size={28} />}
        />
        <StatCard
          title="Najbliższe zawody"
          value={loading ? "—" : stats?.upcomingEventCount ?? 0}
          subtitle="Nadchodzące starty"
          icon={loading ? <Loader2 className="h-7 w-7 animate-spin" /> : <Trophy size={28} />}
        />
        <Link href="/admin/zgloszenia" className="block">
          <StatCard
            title="Nowe zgłoszenia"
            value={loading ? "—" : stats?.pendingRegistrationCount ?? 0}
            subtitle="Oczekują na akceptację"
            icon={
              loading ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : (
                <ClipboardList size={28} />
              )
            }
          />
        </Link>
        <Link href="/admin/skladki" className="block">
          <StatCard
            title="Opłaty"
            value="150 zł"
            subtitle="Składki członkowskie — import listy i rozliczenia"
            icon={<Wallet size={28} />}
          />
        </Link>
        <StatCard
          title="Odwiedziny dziennie"
          value={loading ? "—" : stats?.dailyVisitsToday ?? 0}
          subtitle="Wejścia do aplikacji · dzisiaj"
          icon={loading ? <Loader2 className="h-7 w-7 animate-spin" /> : <Eye size={28} />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="zks-card zks-card-pad">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
              Lista składek
            </h2>
            <Link href="/admin/skladki" className="text-xs uppercase tracking-wide text-zks-gold-bright">
              Otwórz
            </Link>
          </div>
          {loading ? (
            <p className="mt-4 text-sm text-zks-text-muted">Ładowanie...</p>
          ) : children.length === 0 ? (
            <p className="mt-4 text-sm text-zks-text-muted">
              Brak dzieci w aplikacji. Lista pojawi się, gdy rodzic doda dziecko w swoim panelu.
            </p>
          ) : (
            <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {children.slice(0, 12).map((child) => (
                <li
                  key={child.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zks-gold-mid/15 px-3 py-2"
                >
                  <span className="block truncate text-sm text-white">
                    {child.imie} {child.nazwisko}
                  </span>
                  <span className="shrink-0 text-xs font-bold uppercase text-zks-gold-bright">
                    150 zł
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="zks-card zks-card-pad">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
              Rodzice
            </h2>
            <Link href="/admin/uzytkownicy" className="text-xs uppercase tracking-wide text-zks-gold-bright">
              Powiadom
            </Link>
          </div>
          {loading ? (
            <p className="mt-4 text-sm text-zks-text-muted">Ładowanie...</p>
          ) : parents.length === 0 ? (
            <p className="mt-4 text-sm text-zks-text-muted">
              Brak kont z rolą rodzic. Lista pojawi się, gdy rodzic założy konto w aplikacji.
            </p>
          ) : (
            <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {parents.slice(0, 12).map((parent) => (
                <li
                  key={parent.uid}
                  className="rounded-xl border border-zks-gold-mid/15 px-3 py-2"
                >
                  <p className="truncate text-sm text-white">{parentDisplayName(parent)}</p>
                  <p className="truncate text-xs text-zks-text-muted">
                    {parent.email || "brak e-maila"}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {!loading && parents.length > 0 ? (
            <p className="mt-3 text-xs text-zks-text-muted">
              {parents.length} rodziców. Wejdź w Rodzice, zaznacz osoby i wyślij powiadomienie.
            </p>
          ) : null}
        </section>
      </div>

      <PanelSection>
        <DailyVisitsHistory history={stats?.dailyVisitHistory ?? []} loading={loading} />
      </PanelSection>

      <PanelSection>
        <QuickActions />
      </PanelSection>

      <PanelSection>
        <UpcomingEventsTable events={stats?.upcomingEvents ?? []} loading={loading} />
      </PanelSection>
    </PanelPage>
  );
}
