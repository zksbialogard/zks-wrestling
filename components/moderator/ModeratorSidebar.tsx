"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";

import ClubLogo from "@/components/ui/ClubLogo";
import NavGlyph from "@/components/ui/NavGlyph";
import { publicLinks } from "@/components/navbar/navLinks";
import {
  MODERATOR_NAV_ITEMS,
  isModeratorNavActive,
} from "@/lib/moderator-nav";

export default function ModeratorSidebar() {
  const pathname = usePathname();

  return (
    <aside className="rail">
      <div className="rail-brand">
        <ClubLogo size={44} glow />
        <div>
          <p className="panel-topbar-title">ZKS</p>
          <p className="zks-label">Moderator</p>
        </div>
      </div>

      <nav className="rail-nav">
        {MODERATOR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isModeratorNavActive(pathname, item.href);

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
