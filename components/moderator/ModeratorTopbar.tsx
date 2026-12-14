"use client";

import { Home, LogOut } from "lucide-react";
import Link from "next/link";

import NotificationBell from "@/components/notifications/NotificationBell";

type ModeratorTopbarProps = {
  onLogout: () => void;
};

export default function ModeratorTopbar({ onLogout }: ModeratorTopbarProps) {
  return (
    <header className="panel-topbar">
      <div className="panel-topbar-inner">
        <div className="min-w-0">
          <p className="zks-label">ZKS Białogard</p>
          <p className="panel-topbar-title">Panel moderatora</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell />
          <Link href="/" title="Strona główna klubu" className="chrome-btn">
            <Home className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Strona klubu</span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="chrome-btn chrome-btn-danger hidden lg:inline-flex"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.25} />
            Wyloguj
          </button>
        </div>
      </div>
    </header>
  );
}
