"use client";

import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { PanelLoadingState } from "@/components/layout/PanelLayout";
import { db } from "@/lib/firebase";
import { phoneCallHref } from "@/lib/people-directory";
import { accountNeedsReview } from "@/lib/account-approval";
import { getRoleLabel } from "@/lib/user-roles";
import { decideAccountAsAdmin } from "@/lib/users-admin-client";

type PendingAccount = {
  id: string;
  imie?: string;
  nazwisko?: string;
  email?: string;
  telefon?: string;
  rola?: string;
  akceptacja?: string;
};

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<PendingAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, "users"));
      setAccounts(
        snapshot.docs
          .map((item) => ({
            id: item.id,
            ...(item.data() as Omit<PendingAccount, "id">),
          }))
          .filter((item) => accountNeedsReview(item.akceptacja))
      );
    } catch (error) {
      console.error(error);
      toast.error("Nie udało się wczytać nowych kont.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const decide = async (id: string, decision: "zaakceptowane" | "odrzucone") => {
    try {
      setSavingId(id);
      await decideAccountAsAdmin(id, decision);
      setAccounts((current) => current.filter((item) => item.id !== id));
      toast.success(decision === "zaakceptowane" ? "Konto zaakceptowane." : "Konto odrzucone.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać decyzji.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Nowe konta"
        description="Zaakceptuj tylko osoby z klubu. Dopiero wtedy otwiera się panel rodzica albo zawodnika."
      />

      {loading ? (
        <PanelLoadingState label="Ładowanie kont..." />
      ) : accounts.length === 0 ? (
        <div className="zks-card zks-card-pad text-sm text-zks-text-muted">
          Nie ma kont czekających na akceptację.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {accounts.map((account) => {
            const callHref = phoneCallHref(account.telefon);
            const name = `${account.imie || ""} ${account.nazwisko || ""}`.trim() || "Bez nazwiska";

            return (
              <article key={account.id} className="zks-card zks-card-pad">
                <p className="zks-label">{getRoleLabel(account.rola)}</p>
                <h2 className="mt-2 text-xl font-bold text-white">{name}</h2>
                <p className="mt-1 text-sm text-zks-text-muted">{account.email}</p>
                <p className="mt-1 text-sm">
                  {callHref ? (
                    <a href={callHref} className="text-zks-gold-bright">
                      {account.telefon}
                    </a>
                  ) : (
                    <span className="text-zks-text-muted">{account.telefon || "Brak telefonu"}</span>
                  )}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="zks-btn-primary px-4 py-2 text-xs"
                    disabled={savingId === account.id}
                    onClick={() => void decide(account.id, "zaakceptowane")}
                  >
                    Akceptuj
                  </button>
                  <button
                    type="button"
                    className="chrome-btn chrome-btn-danger"
                    disabled={savingId === account.id}
                    onClick={() => void decide(account.id, "odrzucone")}
                  >
                    To nie nasz klub
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
