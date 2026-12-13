"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogOut } from "lucide-react";

import NavGlyph from "@/components/ui/NavGlyph";
import {
  MODERATOR_NAV_ITEMS,
  isModeratorNavActive,
} from "@/lib/moderator-nav";

type ModeratorBottomNavProps = {
  onLogout: () => void;
};

export default function ModeratorBottomNav({ onLogout }: ModeratorBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className="admin-bottom-nav lg:hidden">
      <div className="admin-bottom-nav-inner">
        {MODERATOR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isModeratorNavActive(pathname, item.href);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`admin-bottom-nav-item ${active ? "admin-bottom-nav-item-active" : ""}`}
            >
              <NavGlyph icon={Icon} active={active} size="sm" />
              <span>{item.name}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onLogout}
          className="admin-bottom-nav-item text-red-300"
        >
          <NavGlyph icon={LogOut} size="sm" tone="danger" />
          <span>Wyloguj</span>
        </button>

        <Link href="/" className="admin-bottom-nav-item">
          <NavGlyph icon={Home} size="sm" />
          <span>Strona</span>
        </Link>
      </div>
    </nav>
  );
}
