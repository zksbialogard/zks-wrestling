export type NavLink = {
  label: string;
  href: string;
};

export const publicLinks: NavLink[] = [
  { label: "Start", href: "/" },
  { label: "Terminarz", href: "/kalendarz-imprez" },
  { label: "Wyniki", href: "/zawody/wyniki-zawodow" },
  { label: "O nas", href: "/klub/o-klubie" },
  { label: "Kontakt", href: "/kontakt" },
];

export const downloadLink: NavLink = { label: "Pobierz", href: "/pobierz" };

export const parentLinks: NavLink[] = [
  { label: "Panel Rodzica", href: "/panel-rodzica" },
  { label: "Moje dzieci", href: "/moje-dzieci" },
];

export const adminLinks: NavLink[] = [
  { label: "Dashboard", href: "/admin" },
  { label: "Zawody", href: "/admin/zawody" },
  { label: "Posty", href: "/admin/posty" },
];