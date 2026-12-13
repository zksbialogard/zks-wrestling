"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Loader2,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import MembershipImportPanel from "@/components/admin/membership/MembershipImportPanel";
import MembershipParticipantsPanel from "@/components/admin/membership/MembershipParticipantsPanel";
import { PanelPage, PanelSection } from "@/components/layout/PanelLayout";
import {
  MEMBERSHIP_FEE_START_MONTH,
  formatMembershipAmount,
  formatMembershipPaidAt,
  formatPeriodMonthLabel,
  hasPendingParentPaymentReport,
  isMembershipPeriodAllowed,
  membershipDefaultPeriodMonth,
  membershipPeriodNotAllowedMessage,
} from "@/lib/membership-fee-types";
import { membershipPaymentMethodLabel } from "@/lib/membership-payment-config";
import { loadAdminClubRoster } from "@/lib/admin-roster-client";
import { groupPendingFamilyReports } from "@/lib/family-fee-bill";
import {
  bulkUpdateAdminMembershipFees,
  confirmAdminMembershipFeeReport,
  confirmAdminMembershipFeeReports,
  dismissAdminMembershipFeeReport,
  fetchAdminMembershipFees,
  generateAdminMembershipFees,
  sendAdminMembershipReminders,
  syncAdminFeesFromRoster,
  updateAdminMembershipFeeStatus,
  type MembershipFeeItem,
} from "@/lib/membership-fees-client";

function monthInputValue(periodMonth: string) {
  return `${periodMonth.slice(0, 4)}-${periodMonth.slice(5, 7)}`;
}

function isFeePaid(fee: MembershipFeeItem) {
  return fee.status === "paid";
}

function isFeeUnpaid(fee: MembershipFeeItem) {
  return fee.status === "due" || fee.status === "overdue";
}

function polishFeeCount(count: number) {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;

  if (abs === 1) return "1 składkę";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} składki`;
  }

  return `${count} składek`;
}

function feeRank(fee: MembershipFeeItem) {
  if (hasPendingParentPaymentReport(fee)) return 0;
  if (isFeeUnpaid(fee)) return 1;
  if (fee.status === "paid") return 2;
  return 3;
}

type ViewTab = "all" | "unpaid" | "paid";

export default function AdminSkladkiPage() {
  const [periodMonth, setPeriodMonth] = useState(membershipDefaultPeriodMonth());
  const [fees, setFees] = useState<MembershipFeeItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    paid: 0,
    unpaid: 0,
    waived: 0,
    pendingVerification: 0,
    amountTotal: 0,
    amountPaid: 0,
    amountUnpaid: 0,
  });
  const [view, setView] = useState<ViewTab>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reminding, setReminding] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState<"cash" | "transfer" | "unpaid" | null>(null);
  const [confirmingReports, setConfirmingReports] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const [participantsRefreshKey, setParticipantsRefreshKey] = useState(0);
  const [showTools, setShowTools] = useState(false);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const load = async (month = periodMonth) => {
    if (!isMembershipPeriodAllowed(month)) {
      setFees([]);
      setSummary({
        total: 0,
        paid: 0,
        unpaid: 0,
        waived: 0,
        pendingVerification: 0,
        amountTotal: 0,
        amountPaid: 0,
        amountUnpaid: 0,
      });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const roster = await loadAdminClubRoster();

      if (!roster.children.length) {
        setSyncWarning(
          "W aplikacji nie ma dzieci. Lista pojawi się, gdy rodzic doda dziecko w swoim panelu."
        );
        const data = await fetchAdminMembershipFees(month);
        setFees(data.fees);
        setSummary(data.summary);
        return;
      }

      const data = await syncAdminFeesFromRoster(month, roster.children);
      setFees(data.fees);
      setSummary(data.summary);
      setSyncWarning(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się wczytać składek.");
      try {
        const data = await fetchAdminMembershipFees(month);
        setFees(data.fees);
        setSummary(data.summary);
      } catch {
        setSyncWarning("Nie udało się pobrać listy z aplikacji.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [periodMonth]);

  useEffect(() => {
    setSelectedIds([]);
  }, [periodMonth, view, search]);

  const methodCounts = useMemo(() => {
    const counts = { cash: 0, transfer: 0, blik: 0 };

    for (const fee of fees) {
      if (fee.status !== "paid") continue;
      if (fee.payment_method === "cash") counts.cash += 1;
      if (fee.payment_method === "transfer") counts.transfer += 1;
      if (fee.payment_method === "blik") counts.blik += 1;
    }

    return counts;
  }, [fees]);

  const filteredFees = useMemo(() => {
    let rows = fees.filter((fee) => fee.status !== "waived");

    if (view === "unpaid") {
      rows = rows.filter((fee) => isFeeUnpaid(fee) || hasPendingParentPaymentReport(fee));
    } else if (view === "paid") {
      rows = rows.filter(isFeePaid);
    }

    const query = search.trim().toLowerCase();
    if (query) {
      rows = rows.filter((fee) =>
        `${fee.child_name} ${fee.child_surname}`.toLowerCase().includes(query)
      );
    }

    return [...rows].sort((a, b) => {
      const rankDiff = feeRank(a) - feeRank(b);
      if (rankDiff !== 0) return rankDiff;

      if (a.status === "paid" && b.status === "paid") {
        return (b.paid_at || "").localeCompare(a.paid_at || "");
      }

      return `${a.child_surname} ${a.child_name}`.localeCompare(
        `${b.child_surname} ${b.child_name}`,
        "pl"
      );
    });
  }, [fees, view, search]);

  const recentPayments = useMemo(
    () =>
      fees
        .filter((fee) => fee.status === "paid" && fee.paid_at)
        .sort((a, b) => (b.paid_at || "").localeCompare(a.paid_at || ""))
        .slice(0, 5),
    [fees]
  );

  const handleGenerate = async () => {
    if (!isMembershipPeriodAllowed(periodMonth)) {
      toast.error(membershipPeriodNotAllowedMessage(periodMonth));
      return;
    }

    setGenerating(true);
    try {
      const result = await generateAdminMembershipFees(periodMonth);
      toast.success(
        `Wygenerowano ${result.created} składek (${result.alreadyExisting} już było w systemie).`
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Generowanie nie powiodło się.");
    } finally {
      setGenerating(false);
    }
  };

  const handleRemind = async () => {
    setReminding(true);
    try {
      const result = await sendAdminMembershipReminders(periodMonth);
      toast.success(`Wysłano ${result.notificationsSent} przypomnień (tylko rodzice z aplikacją).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się wysłać przypomnień.");
    } finally {
      setReminding(false);
    }
  };

  const reportedFees = useMemo(
    () => fees.filter((fee) => hasPendingParentPaymentReport(fee)),
    [fees]
  );
  const familyReports = useMemo(() => groupPendingFamilyReports(fees), [fees]);
  const [confirmingFamily, setConfirmingFamily] = useState<string | null>(null);

  const confirmFamily = async (key: string, feeIds: string[]) => {
    setConfirmingFamily(key);
    try {
      const result = await confirmAdminMembershipFeeReports(feeIds);
      toast.success(
        result.updatedCount === 1
          ? "Potwierdzono wpłatę rodziny."
          : `Potwierdzono wpłatę za ${result.updatedCount} dzieci.`
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się potwierdzić wpłaty.");
    } finally {
      setConfirmingFamily(null);
    }
  };

  const confirmReported = async () => {
    if (!reportedFees.length) {
      return;
    }

    setConfirmingReports(true);
    try {
      const result = await confirmAdminMembershipFeeReports(reportedFees.map((fee) => fee.id));
      toast.success(
        result.updatedCount === 1
          ? "Potwierdzono 1 wpłatę."
          : `Potwierdzono ${result.updatedCount} wpłat.`
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się potwierdzić wpłat.");
    } finally {
      setConfirmingReports(false);
    }
  };

  const confirmReport = async (fee: MembershipFeeItem) => {
    setUpdatingId(fee.id);
    try {
      await confirmAdminMembershipFeeReport(fee.id);
      toast.success(
        `Potwierdzono opłatę (${membershipPaymentMethodLabel(fee.parent_reported_method)}).`
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się potwierdzić opłaty.");
    } finally {
      setUpdatingId(null);
    }
  };

  const dismissReport = async (fee: MembershipFeeItem) => {
    setUpdatingId(fee.id);
    try {
      await dismissAdminMembershipFeeReport(fee.id);
      toast.success("Odrzucono zgłoszenie rodzica.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się odrzucić zgłoszenia.");
    } finally {
      setUpdatingId(null);
    }
  };

  const markPaid = async (id: string, paymentMethod: "cash" | "transfer") => {
    setUpdatingId(id);
    try {
      await updateAdminMembershipFeeStatus(id, "paid", { paymentMethod });
      toast.success(
        paymentMethod === "cash"
          ? "Oznaczono jako zapłacone gotówką."
          : "Oznaczono jako zapłacone przelewem."
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać statusu.");
    } finally {
      setUpdatingId(null);
    }
  };

  const markUnpaid = async (fee: MembershipFeeItem) => {
    setUpdatingId(fee.id);
    try {
      const status = fee.due_date < new Date().toISOString().slice(0, 10) ? "overdue" : "due";
      await updateAdminMembershipFeeStatus(fee.id, status);
      toast.success("Oznaczono jako nieopłacone.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać statusu.");
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleIds = filteredFees.map((fee) => fee.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const someVisibleSelected = visibleIds.some((id) => selectedIds.includes(id));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected && !allVisibleSelected;
    }
  }, [someVisibleSelected, allVisibleSelected]);

  const toggleFee = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? [] : visibleIds);
  };

  const bulkMark = async (
    action: "paid" | "unpaid",
    paymentMethod?: "cash" | "transfer"
  ) => {
    if (!selectedIds.length || bulkUpdating) return;

    const running = action === "unpaid" ? "unpaid" : paymentMethod || "cash";
    setBulkUpdating(running);

    try {
      const result = await bulkUpdateAdminMembershipFees({
        ids: selectedIds,
        action,
        paymentMethod,
      });
      const target = action === "paid" ? "opłacone" : "nieopłacone";

      if (result.failedCount > 0 && result.updatedCount === 0) {
        toast.error(`Nie udało się oznaczyć składek jako ${target}.`);
      } else if (result.updatedCount === 0) {
        toast.info(
          action === "paid"
            ? "Zaznaczone składki były już opłacone."
            : "Zaznaczone składki były już nieopłacone."
        );
      } else if (result.failedCount > 0) {
        toast.success(
          `Oznaczono ${polishFeeCount(result.updatedCount)} jako ${target}. Nie udało się zaktualizować ${result.failedCount}.`
        );
      } else {
        toast.success(`Oznaczono ${polishFeeCount(result.updatedCount)} jako ${target}.`);
      }

      setSelectedIds([]);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać statusu.");
    } finally {
      setBulkUpdating(null);
    }
  };

  const periodAllowed = isMembershipPeriodAllowed(periodMonth);

  return (
    <PanelPage>
      <AdminPageHeader
        title="Opłaty"
        description="Generuj bierze dzieci z aplikacji. Osobę spoza aplikacji dopiszesz na liście uczestników. Skreślenie zostaje, nawet jeśli konto w aplikacji nadal istnieje."
      />

      <PanelSection>
        <div className="zks-card zks-card-pad">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <label className="block sm:max-w-xs">
              <span className="mb-2 block text-xs uppercase tracking-wide text-zks-gold-mid">
                Miesiąc
              </span>
              <input
                type="month"
                min={monthInputValue(MEMBERSHIP_FEE_START_MONTH)}
                value={monthInputValue(periodMonth)}
                onChange={(event) => setPeriodMonth(event.target.value)}
                className="w-full rounded-lg border border-zks-gold-mid/30 bg-zks-black px-4 py-3 text-white outline-none"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowTools((value) => !value)}
                className="zks-btn-outline px-4 py-2.5 text-xs"
              >
                {showTools ? "Ukryj narzędzia" : "Lista uczestników"}
              </button>
              <button
                type="button"
                disabled={reminding || loading || !periodAllowed}
                onClick={handleRemind}
                className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
              >
                {reminding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Przypomnienia
              </button>
              <button
                type="button"
                disabled={generating || loading || !periodAllowed}
                onClick={handleGenerate}
                className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Generuj
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
              <p className="text-xs uppercase tracking-wide text-emerald-200/80">Opłacone</p>
              <p className="mt-1 font-[family-name:var(--font-heading)] text-2xl font-bold text-emerald-300">
                {summary.paid}/{summary.total}
              </p>
              <p className="mt-1 text-xs text-emerald-200/70">
                {formatMembershipAmount(summary.amountPaid)}
              </p>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
              <p className="text-xs uppercase tracking-wide text-red-200/80">Do zapłaty</p>
              <p className="mt-1 font-[family-name:var(--font-heading)] text-2xl font-bold text-red-300">
                {summary.unpaid}
              </p>
              <p className="mt-1 text-xs text-red-200/70">
                {formatMembershipAmount(summary.amountUnpaid)}
              </p>
            </div>
            <div className="rounded-xl border border-zks-gold-mid/20 bg-zks-black/30 px-4 py-3 sm:col-span-2">
              <p className="text-xs uppercase tracking-wide text-zks-gold-mid">Sposób płatności</p>
              <p className="mt-2 text-sm text-white">
                Przelew {methodCounts.transfer} · BLIK {methodCounts.blik} · Gotówka{" "}
                {methodCounts.cash}
              </p>
            </div>
          </div>
        </div>

        {showTools ? (
          <div className="mt-4 space-y-4">
            <MembershipImportPanel
              onSaved={() => {
                setParticipantsRefreshKey((value) => value + 1);
                toast.info("Lista zapisana. Kliknij „Generuj”, aby utworzyć należności za ten miesiąc.");
              }}
            />
            <MembershipParticipantsPanel
              refreshKey={participantsRefreshKey}
              onChanged={() => setParticipantsRefreshKey((value) => value + 1)}
            />
          </div>
        ) : null}

        {syncWarning ? (
          <div className="zks-card zks-card-pad mt-4 text-sm text-amber-200">{syncWarning}</div>
        ) : null}

        <h2 className="mb-3 mt-6 font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          Lista składek
        </h2>

        {!periodAllowed ? (
          <div className="zks-card zks-card-pad mt-4 text-sm text-amber-200">
            {membershipPeriodNotAllowedMessage(periodMonth)}
          </div>
        ) : null}

        {reportedFees.length > 0 ? (
          <div className="zks-card zks-card-pad mt-4 flex flex-col gap-3 border-amber-500/30 bg-amber-500/5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-100">
              {reportedFees.length === 1
                ? "1 wpłata czeka na potwierdzenie."
                : reportedFees.length % 10 >= 2 &&
                    reportedFees.length % 10 <= 4 &&
                    (reportedFees.length % 100 < 12 || reportedFees.length % 100 > 14)
                  ? `${reportedFees.length} wpłaty czekają na potwierdzenie.`
                  : `${reportedFees.length} wpłat czeka na potwierdzenie.`}
            </p>
            <button
              type="button"
              disabled={confirmingReports}
              onClick={() => void confirmReported()}
              className="zks-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
            >
              {confirmingReports ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Potwierdź zgłoszone
            </button>
          </div>
        ) : null}

        {recentPayments.length > 0 ? (
          <div className="mt-4">
            <p className="mb-2 text-xs uppercase tracking-wide text-zks-gold-mid">Ostatnie wpłaty</p>
            <ul className="grid gap-2 lg:grid-cols-2">
              {recentPayments.map((fee) => (
                <li
                  key={fee.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">
                      {fee.child_name} {fee.child_surname}
                    </p>
                    <p className="text-xs text-emerald-200/80">
                      {membershipPaymentMethodLabel(fee.payment_method)}
                      {fee.paid_at ? ` · ${formatMembershipPaidAt(fee.paid_at)}` : ""}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-emerald-300">
                    {formatMembershipAmount(fee.amount_grosze)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mb-4 mt-6 flex flex-wrap gap-2">
          {(
            [
              ["all", "Cała lista"],
              ["unpaid", "Do zapłaty"],
              ["paid", "Opłacone"],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setView(tab)}
              className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
                view === tab
                  ? "bg-zks-gold/20 text-zks-gold-bright"
                  : "bg-zks-black text-zks-text-muted hover:text-white"
              }`}
            >
              {label}
              {tab === "paid" && summary.paid > 0 ? ` (${summary.paid})` : ""}
              {tab === "unpaid" && summary.unpaid > 0 ? ` (${summary.unpaid})` : ""}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zks-gold-mid" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Szukaj zawodnika..."
            className="w-full rounded-lg border border-zks-gold-mid/30 bg-zks-black py-3 pl-11 pr-4 text-white outline-none"
          />
        </div>

        {!loading && filteredFees.length > 0 ? (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-zks-gold-mid/20 bg-zks-black/30 px-4 py-3">
            <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                disabled={Boolean(bulkUpdating)}
                className="h-4 w-4"
              />
              Zaznacz wszystkie
              {selectedIds.length > 0 ? (
                <span className="text-zks-text-muted">({selectedIds.length})</span>
              ) : null}
            </label>
            {selectedIds.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(bulkUpdating)}
                  onClick={() => bulkMark("paid", "cash")}
                  className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                >
                  {bulkUpdating === "cash" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Oznacz jako opłacone (gotówka)
                </button>
                <button
                  type="button"
                  disabled={Boolean(bulkUpdating)}
                  onClick={() => bulkMark("paid", "transfer")}
                  className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                >
                  {bulkUpdating === "transfer" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Oznacz jako opłacone (przelew poza aplikacją)
                </button>
                <button
                  type="button"
                  disabled={Boolean(bulkUpdating)}
                  onClick={() => bulkMark("unpaid")}
                  className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                >
                  {bulkUpdating === "unpaid" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <X className="h-3.5 w-3.5" />
                  )}
                  Oznacz jako nieopłacone
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {loading ? (
          <div className="zks-card zks-card-pad mt-4 flex items-center gap-3 text-zks-text-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
            Ładowanie składek...
          </div>
        ) : filteredFees.length === 0 ? (
          <div className="zks-card zks-card-pad panel-empty mt-4 text-center">
            <Wallet className="mx-auto h-10 w-10 text-zks-gold-mid" />
            <h3 className="panel-section-title mt-4">
              {view === "unpaid"
                ? "Wszyscy opłacili"
                : view === "paid"
                  ? "Brak opłaconych składek"
                  : "Brak składek w tym miesiącu"}
            </h3>
            <p className="mt-2 text-sm text-zks-text-muted">
                Dzieci rodziców z aplikacji dopisują się same po odświeżeniu. Osoby spoza aplikacji dodasz w „Lista uczestników”.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {view !== "paid"
              ? familyReports.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium text-white">{group.childNames.join(", ")}</p>
                        <p className="mt-1 text-sm text-zks-text-muted">
                          {formatPeriodMonthLabel(group.periodMonth)} ·{" "}
                          {formatMembershipAmount(group.amountGrosze)} ·{" "}
                          {membershipPaymentMethodLabel(group.method)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(confirmingFamily)}
                        onClick={() => void confirmFamily(group.key, group.feeIds)}
                        className="zks-btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                      >
                        {confirmingFamily === group.key ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        Potwierdź
                      </button>
                    </div>
                  </div>
                ))
              : null}
          <ul className="space-y-2">
            {filteredFees
              .filter((fee) => view === "paid" || !hasPendingParentPaymentReport(fee))
              .map((fee) => {
              const paid = isFeePaid(fee);
              const rowUpdating = updatingId === fee.id;
              const actionsLocked = rowUpdating || Boolean(bulkUpdating);
              const pendingReport = hasPendingParentPaymentReport(fee);
              const method = membershipPaymentMethodLabel(fee.payment_method);
              const when = formatMembershipPaidAt(fee.paid_at);
              const selected = selectedIds.includes(fee.id);

              return (
                <li
                  key={fee.id}
                  className={`rounded-2xl border px-4 py-4 ${
                    pendingReport
                      ? "border-amber-500/30 bg-amber-500/5"
                      : paid
                        ? "border-emerald-500/15 bg-emerald-500/5"
                        : "border-zks-gold-mid/15 bg-zks-black/20"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleFee(fee.id)}
                        disabled={Boolean(bulkUpdating)}
                        aria-label={`Zaznacz ${fee.child_name} ${fee.child_surname}`}
                        className="mt-1 h-4 w-4 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-white">
                          {fee.child_name} {fee.child_surname}
                        </p>
                        <p className="mt-1 text-sm capitalize text-zks-text-muted">
                          {formatPeriodMonthLabel(fee.period_month)} ·{" "}
                          {formatMembershipAmount(fee.amount_grosze)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      {paid ? (
                        <span className="inline-flex rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-300">
                          {method === "—" ? "Opłacone" : `Opłacone — ${method}`}
                        </span>
                      ) : pendingReport ? (
                        <span className="inline-flex rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-200">
                          Zgłoszono — {membershipPaymentMethodLabel(fee.parent_reported_method)}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-300">
                          Nieopłacone
                        </span>
                      )}
                      {paid && when ? <p className="text-xs text-zks-text-muted">{when}</p> : null}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {pendingReport ? (
                      <>
                        <button
                          type="button"
                          disabled={actionsLocked}
                          onClick={() => confirmReport(fee)}
                          className="zks-btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                        >
                          {rowUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          Potwierdź
                        </button>
                        <button
                          type="button"
                          disabled={actionsLocked}
                          onClick={() => dismissReport(fee)}
                          className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                        >
                          Odrzuć
                        </button>
                      </>
                    ) : paid ? (
                      <button
                        type="button"
                        disabled={actionsLocked}
                        onClick={() => markUnpaid(fee)}
                        className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                      >
                        {rowUpdating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" />
                        )}
                        Cofnij, jeśli nie wpłynęło
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={actionsLocked}
                          onClick={() => markPaid(fee.id, "cash")}
                          className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                        >
                          {rowUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Gotówka na sali
                        </button>
                        <button
                          type="button"
                          disabled={actionsLocked}
                          onClick={() => markPaid(fee.id, "transfer")}
                          className="zks-btn-outline inline-flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-40"
                        >
                          Przelew poza aplikacją
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          </div>
        )}
      </PanelSection>
    </PanelPage>
  );
}
