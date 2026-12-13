"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import UpcomingEventsTable from "@/components/admin/UpcomingEventsTable";
import { PanelLoadingState, PanelPage } from "@/components/layout/PanelLayout";
import { buildAdminHomeRows } from "@/lib/admin-home";
import { fetchAdminDashboardStats } from "@/lib/admin-dashboard-client";
import type { AdminDashboardStats } from "@/lib/admin-dashboard";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchAdminDashboardStats();
        setStats(data);
      } catch (error) {
        console.error(error);
        toast.error(
          error instanceof Error ? error.message : "Nie udało się wczytać pulpitu."
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const nextEvent = stats?.upcomingEvents[0];
  const rows = buildAdminHomeRows({
    nextEvent: nextEvent
      ? {
          id: nextEvent.id,
          title: nextEvent.title,
          dateLabel: nextEvent.dateLabel,
          onListCount: nextEvent.athleteCount,
        }
      : null,
    reportedFeeCount: stats?.reportedFeeCount ?? 0,
    athleteCount: stats?.athleteCount ?? 0,
    parentCount: stats?.parentCount ?? 0,
  });

  return (
    <PanelPage>
      <AdminPageHeader
        title="Pulpit"
        description="Najbliższe zawody, składki do potwierdzenia i ludzie."
      />

      {loading ? (
        <PanelLoadingState label="Ładowanie pulpitu..." />
      ) : (
        <div className="flex flex-col gap-3">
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

      <UpcomingEventsTable events={stats?.upcomingEvents ?? []} loading={loading} />
    </PanelPage>
  );
}
