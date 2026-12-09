import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  Bell,
  Dumbbell,
  Film,
  Images,
  LayoutDashboard,
  Medal,
  Newspaper,
  Trophy,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

export type AdminNavItem = {
  id: string;
  name: string;
  href: string;
  icon: LucideIcon;
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: "dashboard", name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { id: "skladki", name: "Opłaty", href: "/admin/skladki", icon: Wallet },
  { id: "zawody", name: "Zawody", href: "/admin/zawody", icon: Trophy },
  { id: "wyniki", name: "Wyniki zawodów", href: "/admin/wyniki-zawodow", icon: Medal },
  { id: "zawodnicy", name: "Zawodnicy", href: "/admin/zawodnicy", icon: Users },
  { id: "treningi", name: "Treningi", href: "/admin/treningi", icon: Dumbbell },
  { id: "rodzice", name: "Rodzice", href: "/admin/uzytkownicy", icon: UserRound },
  { id: "zgloszenia", name: "Zgłoszenia", href: "/admin/zgloszenia", icon: ClipboardList },
  { id: "aktualnosci", name: "Aktualności", href: "/admin/aktualnosci", icon: Newspaper },
  { id: "szablony", name: "Powiadomienia", href: "/admin/szablony", icon: Bell },
  { id: "galeria", name: "Galeria", href: "/admin/galeria", icon: Images },
  { id: "wideo", name: "Wideo", href: "/admin/wideo", icon: Film },
];

export const ADMIN_BOTTOM_PRIMARY: AdminNavItem[] = [
  ADMIN_NAV_ITEMS[0],
  ADMIN_NAV_ITEMS[1],
  ADMIN_NAV_ITEMS[6],
  ADMIN_NAV_ITEMS[2],
];

export const ADMIN_BOTTOM_MORE: AdminNavItem[] = [
  ADMIN_NAV_ITEMS[3],
  ADMIN_NAV_ITEMS[4],
  ADMIN_NAV_ITEMS[5],
  ADMIN_NAV_ITEMS[7],
  ADMIN_NAV_ITEMS[8],
  ADMIN_NAV_ITEMS[9],
  ADMIN_NAV_ITEMS[10],
  ADMIN_NAV_ITEMS[11],
];

export function isAdminNavActive(pathname: string, href: string) {
  return pathname === href || (href !== "/admin" && pathname.startsWith(href));
}
