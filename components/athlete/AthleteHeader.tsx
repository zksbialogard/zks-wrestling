"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import ClubLogo from "@/components/ui/ClubLogo";
import NotificationBell from "@/components/notifications/NotificationBell";

export default function AthleteHeader() {
  const router = useRouter();
  const { profile, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="border-b border-zks-gold-mid/20 bg-zks-black/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <ClubLogo size={44} glow />
          <div className="min-w-0">
            <p className="zks-label text-[10px]">Panel zawodnika</p>
            <h1 className="truncate font-[family-name:var(--font-heading)] text-xl font-bold uppercase text-white sm:text-2xl">
              Witaj, {profile?.imie || "Zawodniku"}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell />

          <Link
            href="/panel-zawodnika/profil"
            aria-label="Profil"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-zks-gold-mid/40 bg-zks-gold/10 font-[family-name:var(--font-heading)] text-sm font-bold text-zks-gold-bright transition hover:border-zks-gold-bright"
          >
            {(profile?.imie || "Z").trim().charAt(0).toUpperCase()}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Wyloguj"
            className="zks-btn-outline inline-flex items-center gap-2 px-3 py-2.5 text-xs sm:px-4"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Wyloguj</span>
          </button>
        </div>
      </div>
    </header>
  );
}
