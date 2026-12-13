import { CalendarDays, Home, Newspaper, type LucideIcon } from "lucide-react";

export type AthleteNavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  matches: string[];
};

export const athleteNavLinks: AthleteNavLink[] = [
  {
    href: "/panel-zawodnika",
    label: "Start",
    icon: Home,
    matches: ["/panel-zawodnika"],
  },
  {
    href: "/panel-zawodnika/plan",
    label: "Plan",
    icon: CalendarDays,
    matches: ["/panel-zawodnika/plan", "/panel-zawodnika/treningi", "/panel-zawodnika/zawody"],
  },
  {
    href: "/panel-zawodnika/klub",
    label: "Klub",
    icon: Newspaper,
    matches: ["/panel-zawodnika/klub", "/panel-zawodnika/galeria", "/panel-zawodnika/powiadomienia"],
  },
];

export function isAthleteNavActive(pathname: string, link: AthleteNavLink) {
  if (link.href === "/panel-zawodnika") {
    return pathname === "/panel-zawodnika";
  }

  return link.matches.some(
    (href) => pathname === href || pathname.startsWith(`${href}/`)
  );
}
