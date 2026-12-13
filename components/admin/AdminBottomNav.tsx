"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import NavGlyph from "@/components/ui/NavGlyph";
import { adminNavForRole, isAdminNavActive } from "@/lib/admin-nav";

export default function AdminBottomNav() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const navItems = adminNavForRole(profile?.rola);

  return (
    <nav className="admin-bottom-nav lg:hidden">
      <div
        className="admin-bottom-nav-inner"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isAdminNavActive(pathname, item);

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
      </div>
    </nav>
  );
}
