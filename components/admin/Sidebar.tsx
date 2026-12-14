"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogOut } from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import ClubLogo from "@/components/ui/ClubLogo";
import NavGlyph from "@/components/ui/NavGlyph";
import { adminNavForRole, isAdminNavActive } from "@/lib/admin-nav";
import { publicLinks } from "@/components/navbar/navLinks";
import { isLimitedStaffRole } from "@/lib/user-roles";

export default function Sidebar() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const navItems = adminNavForRole(profile?.rola);
  const limited = isLimitedStaffRole(profile?.rola);

  return (
    <aside className="rail">
      <div className="rail-brand">
        <ClubLogo size={44} glow />
        <div>
          <p className="panel-topbar-title">ZKS</p>
          <p className="zks-label">{limited ? "Panel klubu" : "Admin"}</p>
        </div>
      </div>

      <nav className="rail-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isAdminNavActive(pathname, item);

          return (
            <Link
              key={item.id}
              href={item.href}
              className={`rail-link${active ? " is-active" : ""}`}
            >
              <NavGlyph icon={Icon} active={active} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="rail-foot">
        <p className="rail-label">Strona klubu</p>
        <Link href="/" className="rail-link">
          <NavGlyph icon={Home} />
          Strona główna
        </Link>
        {publicLinks.slice(1).map((link) => (
          <Link key={link.href} href={link.href} className="rail-link rail-link-quiet">
            {link.label}
          </Link>
        ))}
      </div>
    </aside>
  );
}
