"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";

import { accountNeedsReview, pendingAccountsTitle } from "@/lib/account-approval";
import { db } from "@/lib/firebase";

export default function PendingAccountsNotice() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const snapshot = await getDocs(collection(db, "users"));
        const waiting = snapshot.docs.filter((item) =>
          accountNeedsReview(item.data().akceptacja)
        ).length;
        if (!cancelled) {
          setCount(waiting);
        }
      } catch {
        if (!cancelled) {
          setCount(0);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (count === 0) {
    return null;
  }

  return (
    <Link href="/admin/konta" className="zks-card zks-card-pad block border-zks-gold-bright/40">
      <p className="zks-label">Nowe konta</p>
      <p className="mt-2 font-[family-name:var(--font-heading)] text-xl font-bold uppercase text-white">
        {pendingAccountsTitle(count)}
      </p>
      <p className="mt-1 text-sm text-zks-text-muted">Sprawdź, czy to osoba z klubu.</p>
    </Link>
  );
}
