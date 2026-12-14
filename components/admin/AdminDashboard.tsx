"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import PendingAccountsNotice from "@/components/admin/PendingAccountsNotice";
import UpcomingEventsTable from "@/components/admin/UpcomingEventsTable";
import { PanelLoadingState, PanelPage } from "@/components/layout/PanelLayout";
import { buildAdminHomeRows, reportedFeePreviewLine } from "@/lib/admin-home";
import { fetchAdminDashboardStats } from "@/lib/admin-dashboard-client";
import type { AdminDashboardStats } from "@/lib/admin-dashboard";
import { confirmAdminMembershipFeeReport } from "@/lib/membership-fees-client";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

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
  const reportedFees = stats?.reportedFees ?? [];

  const confirmFee = async (id: string) => {
    try {
      setConfirmingId(id);
      await confirmAdminMembershipFeeReport(id);
      setStats(await fetchAdminDashboardStats());
      toast.success("Wpłata potwierdzona.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się potwierdzić wpłaty.");
    } finally {
      setConfirmingId(null);
    }
  };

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
          <PendingAccountsNotice />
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
          {reportedFees.length > 0 ? (
            <section className="zks-card zks-card-pad">
              <h2 className="font-[family-name:var(--font-heading)] text-xl font-bold text-white">
                Do potwierdzenia
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {reportedFees.map((fee) => (
                  <li
                    key={fee.id}
                    className="flex flex-col gap-3 rounded-xl border border-zks-gold-mid/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <p className="text-sm text-white">{reportedFeePreviewLine(fee)}</p>
                    <button
                      type="button"
                      disabled={confirmingId === fee.id}
                      onClick={() => void confirmFee(fee.id)}
                      className="zks-btn-primary px-4 py-2 text-xs disabled:opacity-60"
                    >
                      {confirmingId === fee.id ? "Potwierdzanie..." : "Potwierdź"}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <UpcomingEventsTable events={stats?.upcomingEvents ?? []} loading={loading} />
    </PanelPage>
  );
}
