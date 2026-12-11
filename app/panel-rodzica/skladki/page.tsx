"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import MembershipPaymentActions from "@/components/membership/MembershipPaymentActions";
import {
  MEMBERSHIP_FEE_GROSZE,
  MEMBERSHIP_FEE_START_MONTH,
  formatMembershipAmount,
  formatMembershipPaidAt,
  formatPeriodMonthLabel,
  paidMembershipFeeLabel,
  parentCanUndoOwnMembershipFee,
} from "@/lib/membership-fee-types";
import { membershipPaymentMethodLabel } from "@/lib/membership-payment-config";
import {
  fetchMyMembershipFees,
  undoMembershipFeePayment,
  type MembershipFeeItem,
} from "@/lib/membership-fees-client";

export default function ParentSkladkiPage() {
  const { user } = useAuth();
  const [fees, setFees] = useState<MembershipFeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [undoingId, setUndoingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;

    setLoading(true);

    try {
      const data = await fetchMyMembershipFees();
      setFees(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się pobrać składek.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const relevantFees = useMemo(
    () => fees.filter((fee) => fee.period_month >= MEMBERSHIP_FEE_START_MONTH),
    [fees]
  );

  const unpaidFees = useMemo(
    () => relevantFees.filter((fee) => fee.status === "due" || fee.status === "overdue"),
    [relevantFees]
  );

  const paidFees = useMemo(
    () =>
      relevantFees
        .filter((fee) => fee.status === "paid")
        .sort((a, b) => (b.paid_at || b.period_month).localeCompare(a.paid_at || a.period_month)),
    [relevantFees]
  );

  async function undoPayment(fee: MembershipFeeItem) {
    if (!window.confirm("Na pewno? Składka wróci jako nieopłacona.")) {
      return;
    }

    setUndoingId(fee.id);

    try {
      await undoMembershipFeePayment(fee.id);
      toast.success("Cofnięto płatność. Składka jest znowu nieopłacona.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się cofnąć płatności.");
    } finally {
      setUndoingId(null);
    }
  }

  return (
    <div className="min-w-0">
      <h2 className="font-[family-name:var(--font-heading)] text-2xl font-bold uppercase text-white sm:text-3xl">
        Opłaty
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-zks-text-muted">
        Składka członkowska {formatMembershipAmount(MEMBERSHIP_FEE_GROSZE)} miesięcznie za każde
        dziecko. Przelew i BLIK opłacasz w banku, a potem potwierdzasz. Jeśli zapłaciłeś
        gotówką, wystarczy jedno potwierdzenie — klub od razu dostaje informację, kto zapłacił
        i w jaki sposób. Własne potwierdzenie możesz cofnąć, jeśli okazało się pomyłką.
      </p>

      {loading ? (
        <div className="zks-card mt-6 flex items-center gap-3 p-6 text-zks-text-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
          Ładowanie...
        </div>
      ) : unpaidFees.length > 0 ? (
        <ul className="mt-6 space-y-4">
          {unpaidFees.map((fee) => (
            <li key={fee.id} className="zks-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-[family-name:var(--font-heading)] text-xl font-bold uppercase text-white">
                    {fee.child_name} {fee.child_surname}
                  </h3>
                  <p className="mt-1 text-sm capitalize text-zks-text-muted">
                    {formatPeriodMonthLabel(fee.period_month)}
                  </p>
                </div>
                <p className="font-[family-name:var(--font-heading)] text-2xl font-bold text-zks-gold-bright">
                  {formatMembershipAmount(fee.amount_grosze)}
                </p>
              </div>
              <MembershipPaymentActions fee={fee} onPaid={() => void load()} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="zks-card mt-6 rounded-2xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
          <h3 className="mt-4 font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
            Brak opłat do uregulowania
          </h3>
        </div>
      )}

      {paidFees.length > 0 ? (
        <ul className="mt-6 space-y-2">
          {paidFees.map((fee) => {
            const method = membershipPaymentMethodLabel(fee.payment_method);
            const when = formatMembershipPaidAt(fee.paid_at);
            const canUndo = Boolean(user && parentCanUndoOwnMembershipFee(fee, user.uid));
            const undoing = undoingId === fee.id;

            return (
              <li
                key={fee.id}
                className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p>
                      {fee.child_name} {fee.child_surname} — {paidMembershipFeeLabel(fee.period_month)}
                      {method !== "—" ? ` · ${method}` : ""}
                    </p>
                    {when ? <p className="mt-1 text-xs text-emerald-200/70">{when}</p> : null}
                  </div>
                  {canUndo ? (
                    <button
                      type="button"
                      disabled={Boolean(undoingId)}
                      onClick={() => void undoPayment(fee)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 px-3 py-2 text-xs font-medium text-emerald-100 transition hover:bg-emerald-500/10 disabled:opacity-60"
                    >
                      {undoing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Undo2 className="h-3.5 w-3.5" />
                      )}
                      Jednak nie zapłaciłem
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
