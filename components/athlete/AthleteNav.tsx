"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import { useAuth } from "@/components/auth/AuthProvider";
import NavGlyph from "@/components/ui/NavGlyph";

import AthleteMobileNav from "./AthleteMobileNav";
import { athleteNavLinks, isAthleteNavActive } from "./athleteNavLinks";

export default function AthleteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <>
      <aside className="rail">
        <nav className="rail-nav">
          {athleteNavLinks.map((link) => {
            const Icon = link.icon;
            const active = isAthleteNavActive(pathname, link);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rail-link${active ? " is-active" : ""}`}
              >
                <NavGlyph icon={Icon} active={active} />
                <span className="flex-1">{link.label}</span>
              </Link>
            );
          })}

          <button type="button" onClick={handleLogout} className="rail-link rail-link-danger">
            <NavGlyph icon={LogOut} tone="danger" />
            Wyloguj
          </button>
        </nav>
      </aside>

      <AthleteMobileNav />
    </>
  );
}
