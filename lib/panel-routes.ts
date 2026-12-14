import { canAccessPanel, isGuestRole, isLimitedStaffRole } from "./user-roles";
import { isAccountApproved } from "./account-approval";

const LIMITED_ADMIN_PREFIXES = [
  "/admin/plan",
  "/admin/zawody",
  "/admin/wiadomosc",
  "/admin/aktualnosci",
  "/admin/galeria",
  "/admin/wideo",
];

export function hasParentPanelAccess(rola?: string): boolean {
  return rola === "rodzic";
}

export function canAccessAdminPath(pathname: string, rola?: string): boolean {
  if (rola === "admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/");
  }

  if (!isLimitedStaffRole(rola)) {
    return false;
  }

  return LIMITED_ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function hasModeratorPanelAccess(rola?: string): boolean {
  return rola === "moderator";
}

export function getPanelHref(rola?: string): string {
  if (isGuestRole(rola) || !canAccessPanel(rola)) {
    return "/";
  }

  if (rola === "admin") {
    return "/admin";
  }

  if (isLimitedStaffRole(rola)) {
    return "/admin/plan";
  }

  if (rola === "zawodnik") {
    return "/panel-zawodnika";
  }

  return "/panel-rodzica";
}

export function getPanelHrefForProfile(profile?: { rola?: string; akceptacja?: string | null }) {
  if (profile && !isAccountApproved(profile.akceptacja)) {
    return "/konto/oczekuje";
  }

  return getPanelHref(profile?.rola);
}

export function getPanelLabel(rola?: string): string {
  if (isGuestRole(rola)) {
    return "Tryb gościa";
  }

  if (rola === "admin") {
    return "Panel admina";
  }

  if (rola === "zawodnik") {
    return "Panel zawodnika";
  }

  if (rola === "trener") {
    return "Panel trenera";
  }

  if (rola === "moderator") {
    return "Panel moderatora";
  }

  return "Panel rodzica";
}

export function getPanelButtonLabel(_rola?: string): string {
  return "Mój Panel";
}

export function isProtectedPanelPath(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/moderator") ||
    pathname.startsWith("/panel-rodzica") ||
    pathname.startsWith("/panel-zawodnika") ||
    pathname.startsWith("/moje-dzieci") ||
    pathname.startsWith("/powiadomienia")
  );
}

export function isPanelPathAllowedForRole(pathname: string, rola?: string): boolean {
  if (!rola) {
    return false;
  }

  if (pathname.startsWith("/admin")) {
    return canAccessAdminPath(pathname, rola);
  }

  if (pathname.startsWith("/moderator")) {
    return rola === "moderator";
  }

  if (pathname.startsWith("/panel-zawodnika")) {
    return rola === "zawodnik";
  }

  if (pathname.startsWith("/panel-rodzica") || pathname.startsWith("/moje-dzieci")) {
    return hasParentPanelAccess(rola);
  }

  if (pathname.startsWith("/powiadomienia")) {
    return canAccessPanel(rola);
  }

  return true;
}
