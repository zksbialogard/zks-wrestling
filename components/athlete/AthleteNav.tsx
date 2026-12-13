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
      <aside className="hidden w-64 shrink-0 border-r border-zks-gold-mid/15 bg-zks-charcoal lg:block">
        <nav className="space-y-1 p-4">
          {athleteNavLinks.map((link) => {
            const Icon = link.icon;
            const active = isAthleteNavActive(pathname, link);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-3 font-[family-name:var(--font-heading)] text-sm font-medium uppercase tracking-wide transition ${
                  active
                    ? "bg-zks-gold/15 text-zks-gold-bright shadow-gold-glow-sm"
                    : "text-zks-text hover:bg-zks-black hover:text-zks-gold-mid"
                }`}
              >
                <NavGlyph icon={Icon} active={active} />
                <span className="flex-1">{link.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
          >
            <NavGlyph icon={LogOut} tone="danger" />
            Wyloguj
          </button>
        </nav>
      </aside>

      <AthleteMobileNav />
    </>
  );
}
