"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import NavGlyph from "@/components/ui/NavGlyph";

import { athleteNavLinks, isAthleteNavActive } from "./athleteNavLinks";

export default function AthleteMobileNav() {
  const pathname = usePathname();

  return (
    <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-zks-gold-mid/20 bg-zks-black/95 backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-0.5 px-1 py-1.5">
        {athleteNavLinks.map((link) => {
          const Icon = link.icon;
          const active = isAthleteNavActive(pathname, link);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium uppercase tracking-wide transition ${
                active
                  ? "bg-zks-gold/10 text-zks-gold-bright"
                  : "text-zks-text-muted active:bg-zks-charcoal"
              }`}
            >
              <NavGlyph icon={Icon} active={active} size="sm" />
              <span className="max-w-full truncate">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
