"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import {
  getPanelHref,
  isPanelPathAllowedForRole,
  isProtectedPanelPath,
} from "@/lib/panel-routes";
import { canAccessPanel, isClubStaffRole, isGuestRole } from "@/lib/user-roles";
import { isAccountApproved } from "@/lib/account-approval";

type Props = {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireModerator?: boolean;
  requireRole?: "rodzic" | "zawodnik";
};

export default function AuthGuard({
  children,
  requireAdmin = false,
  requireModerator = false,
  requireRole,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, ready, loadingProfile } = useAuth();

  useEffect(() => {
    if (!ready || loadingProfile) return;

    if (!user) {
      const next = encodeURIComponent(pathname);
      router.replace(`/login?next=${next}`);
      return;
    }

    if (!profile) {
      router.replace("/");
      return;
    }

    if (!isAccountApproved(profile.akceptacja)) {
      router.replace("/konto/oczekuje");
      return;
    }

    if (isGuestRole(profile.rola) && isProtectedPanelPath(pathname)) {
      router.replace("/");
      return;
    }

    if (
      isProtectedPanelPath(pathname) &&
      !isPanelPathAllowedForRole(pathname, profile.rola)
    ) {
      router.replace(getPanelHref(profile.rola));
      return;
    }

    if (requireAdmin && !isClubStaffRole(profile.rola)) {
      router.replace(getPanelHref(profile.rola));
      return;
    }

    if (requireModerator && profile.rola !== "moderator") {
      router.replace(getPanelHref(profile.rola));
      return;
    }

    if (requireRole === "rodzic" && profile.rola === "zawodnik") {
      router.replace("/panel-zawodnika");
      return;
    }

    if (requireRole === "zawodnik" && profile.rola !== "zawodnik") {
      router.replace(getPanelHref(profile.rola));
    }
  }, [
    ready,
    loadingProfile,
    user,
    profile,
    requireAdmin,
    requireModerator,
    requireRole,
    router,
    pathname,
  ]);

  if (!ready || loadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zks-black text-zks-text">
        Trwa wczytywanie sesji...
      </div>
    );
  }

  if (!user || !profile || !isAccountApproved(profile.akceptacja)) {
    return null;
  }

  if (isGuestRole(profile.rola) && isProtectedPanelPath(pathname)) {
    return null;
  }

  if (
    isProtectedPanelPath(pathname) &&
    !isPanelPathAllowedForRole(pathname, profile.rola)
  ) {
    return null;
  }

  if (requireAdmin && !isClubStaffRole(profile.rola)) {
    return null;
  }

  if (requireModerator && profile.rola !== "moderator") {
    return null;
  }

  if (requireRole === "rodzic" && profile.rola === "zawodnik") {
    return null;
  }

  if (requireRole === "zawodnik" && profile.rola !== "zawodnik") {
    return null;
  }

  return <>{children}</>;
}
