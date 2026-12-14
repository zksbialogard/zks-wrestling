"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { isAccountApproved } from "@/lib/account-approval";
import { getPanelHref } from "@/lib/panel-routes";
import { getRoleLabel } from "@/lib/user-roles";

export default function AccountWaitingPage() {
  const router = useRouter();
  const { user, profile, ready, loadingProfile, logout } = useAuth();

  useEffect(() => {
    if (!ready || loadingProfile) {
      return;
    }

    if (!user || !profile) {
      router.replace("/login");
      return;
    }

    if (isAccountApproved(profile.akceptacja)) {
      router.replace(getPanelHref(profile.rola));
    }
  }, [ready, loadingProfile, user, profile, router]);

  const rejected = profile?.akceptacja === "odrzucone";

  return (
    <main className="app-page flex min-h-screen items-start justify-center">
      <div className="app-page-inner w-full max-w-lg">
        <section className="zks-card zks-card-pad">
          <p className="zks-label">Konto w klubie</p>
          <h1 className="panel-title mt-3">
            {rejected ? "Konto nie zostało przyjęte" : "Czekamy na akceptację"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zks-text-muted">
            {rejected
              ? "Klub nie potwierdził, że to konto należy do osoby z ZKS Białogard."
              : `Zgłoszenie jako ${getRoleLabel(profile?.rola).toLowerCase()} jest u administratora. Panel otworzy się po akceptacji.`}
          </p>
          <button
            type="button"
            className="chrome-btn chrome-btn-danger mt-5"
            onClick={() => void logout().then(() => router.push("/"))}
          >
            Wyloguj
          </button>
        </section>
      </div>
    </main>
  );
}
