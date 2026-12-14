"use client";

import { Home, LogOut } from "lucide-react";
import Link from "next/link";

import NotificationBell from "@/components/notifications/NotificationBell";

type TopbarProps = {
  onLogout: () => void;
};

export default function Topbar({ onLogout }: TopbarProps) {
  return (
    <header className="panel-topbar">
      <div className="panel-topbar-inner">
        <div className="min-w-0">
          <p className="zks-label">ZKS Białogard</p>
          <p className="panel-topbar-title">Panel admina</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/" title="Strona główna klubu" className="chrome-btn">
            <Home className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Strona klubu</span>
          </Link>

          <NotificationBell />

          <button type="button" aria-label="Wyloguj" onClick={onLogout} className="chrome-btn chrome-btn-danger">
            <LogOut className="h-4 w-4" strokeWidth={2.25} />
            <span className="hidden sm:inline">Wyloguj</span>
          </button>
        </div>
      </div>
    </header>
  );
}
