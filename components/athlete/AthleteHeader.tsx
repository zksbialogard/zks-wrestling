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
    <header className="panel-topbar">
      <div className="panel-topbar-inner">
        <div className="flex min-w-0 items-center gap-3">
          <ClubLogo size={44} glow />
          <div className="min-w-0">
            <p className="zks-label">Panel zawodnika</p>
            <p className="panel-topbar-title truncate">Witaj, {profile?.imie || "Zawodniku"}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <NotificationBell />

          <Link
            href="/panel-zawodnika/profil"
            aria-label="Profil"
            className="profile-chip"
          >
            {(profile?.imie || "Z").trim().charAt(0).toUpperCase()}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Wyloguj"
            className="chrome-btn chrome-btn-danger"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Wyloguj</span>
          </button>
        </div>
      </div>
    </header>
  );
}
