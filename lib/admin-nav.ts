import type { LucideIcon } from "lucide-react";
import { isLimitedStaffRole } from "./user-roles";
import {
  Bell,
  CalendarDays,
  Dumbbell,
  Film,
  Images,
  LayoutDashboard,
  Newspaper,
  Trophy,
  UserCheck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

export type AdminNavItem = {
  id: string;
  name: string;
  href: string;
  icon: LucideIcon;
  matches: string[];
};

export type AdminSectionLink = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: "dashboard",
    name: "Pulpit",
    href: "/admin",
    icon: LayoutDashboard,
    matches: [],
  },
  {
    id: "ludzie",
    name: "Ludzie",
    href: "/admin/ludzie",
    icon: Users,
    matches: ["/admin/ludzie", "/admin/zawodnicy", "/admin/uzytkownicy", "/admin/konta"],
  },
  {
    id: "skladki",
    name: "Opłaty",
    href: "/admin/skladki",
    icon: Wallet,
    matches: ["/admin/skladki"],
  },
  {
    id: "plan",
    name: "Plan",
    href: "/admin/plan",
    icon: CalendarDays,
    matches: [
      "/admin/plan",
      "/admin/treningi",
      "/admin/zawody",
      "/admin/zgloszenia",
      "/admin/wyniki-zawodow",
    ],
  },
  {
    id: "wiadomosc",
    name: "Klub",
    href: "/admin/wiadomosc",
    icon: Newspaper,
    matches: [
      "/admin/wiadomosc",
      "/admin/aktualnosci",
      "/admin/galeria",
      "/admin/wideo",
      "/admin/szablony",
    ],
  },
];

export const ADMIN_LUDZIE_LINKS: AdminSectionLink[] = [
  {
    href: "/admin/zawodnicy",
    title: "Zawodnicy",
    description: "Lista dzieci, grupy i dane startowe.",
    icon: Users,
  },
  {
    href: "/admin/konta",
    title: "Nowe konta",
    description: "Akceptacja rodzica albo zawodnika z klubu.",
    icon: UserCheck,
  },
  {
    href: "/admin/uzytkownicy",
    title: "Rodzice",
    description: "Konta opiekunów i kontakt do nich.",
    icon: UserRound,
  },
];

export function adminNavForRole(rola?: string) {
  if (isLimitedStaffRole(rola)) {
    return ADMIN_NAV_ITEMS.filter((item) => item.id === "plan" || item.id === "wiadomosc");
  }

  return ADMIN_NAV_ITEMS;
}

export const ADMIN_PLAN_LINKS_LIMITED: AdminSectionLink[] = [
  {
    href: "/admin/zawody",
    title: "Zawody",
    description: "Terminarz startów i zapisy.",
    icon: Trophy,
  },
];

export const ADMIN_PLAN_LINKS: AdminSectionLink[] = [
  {
    href: "/admin/treningi",
    title: "Treningi",
    description: "Odwołania i zmiany godzin grup.",
    icon: Dumbbell,
  },
  {
    href: "/admin/zawody",
    title: "Zawody",
    description: "Lista dzieci i miejsca są przy konkretnych zawodach.",
    icon: Trophy,
  },
];

export const ADMIN_CLUB_LINKS: AdminSectionLink[] = [
  {
    href: "/admin/aktualnosci",
    title: "Aktualności",
    description: "Komunikat, który widzą rodzice w Klubie.",
    icon: Newspaper,
  },
  {
    href: "/admin/galeria",
    title: "Zdjęcia",
    description: "Galeria z treningów i zawodów.",
    icon: Images,
  },
  {
    href: "/admin/wideo",
    title: "Filmy",
    description: "Nagrania z YouTube albo krótkie pliki.",
    icon: Film,
  },
  {
    href: "/admin/szablony",
    title: "Powiadomienia",
    description: "Wiadomość push i szablony do rodziców.",
    icon: Bell,
  },
];

export function isAdminNavActive(pathname: string, item: AdminNavItem) {
  if (item.href === "/admin") {
    return pathname === "/admin";
  }

  return item.matches.some(
    (href) => pathname === href || pathname.startsWith(`${href}/`)
  );
}
