"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import { useAuth } from "@/components/auth/AuthProvider";
import { PublicPageShell } from "@/components/layout/PublicPageShell";

import NotificationsPanel from "./NotificationsPanel";

function profileSettingsHref(rola: string | undefined, panelHref: string) {
  if (rola === "zawodnik") {
    return "/panel-zawodnika/profil";
  }

  if (rola === "rodzic") {
    return "/panel-rodzica/profil";
  }

  return panelHref;
}

export default function NotificationsPageClient() {
  const { profile, panelHref } = useAuth();

  return (
    <AuthGuard>
      <PublicPageShell maxWidth="max-w-5xl">
        <NotificationsPanel profileHref={profileSettingsHref(profile?.rola, panelHref)} />
      </PublicPageShell>
    </AuthGuard>
  );
}
