import { CalendarDays, Home, Newspaper, Wallet, type LucideIcon } from "lucide-react";

export type ParentNavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  matches: string[];
};

export const parentNavLinks: ParentNavLink[] = [
  {
    href: "/panel-rodzica",
    label: "Start",
    icon: Home,
    matches: ["/panel-rodzica"],
  },
  {
    href: "/panel-rodzica/plan",
    label: "Plan",
    icon: CalendarDays,
    matches: ["/panel-rodzica/plan", "/panel-rodzica/treningi"],
  },
  {
    href: "/panel-rodzica/skladki",
    label: "Opłaty",
    icon: Wallet,
    matches: ["/panel-rodzica/skladki"],
  },
  {
    href: "/panel-rodzica/klub",
    label: "Klub",
    icon: Newspaper,
    matches: ["/panel-rodzica/klub", "/panel-rodzica/galeria", "/panel-rodzica/powiadomienia"],
  },
];

export function isParentNavActive(pathname: string, link: ParentNavLink) {
  if (link.href === "/panel-rodzica") {
    return pathname === "/panel-rodzica";
  }

  return link.matches.some(
    (href) => pathname === href || pathname.startsWith(`${href}/`)
  );
}
