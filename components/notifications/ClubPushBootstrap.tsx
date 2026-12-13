"use client";

import { useEffect } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { ensureWebPushSubscription } from "@/lib/push-client";
import { canAccessPanel } from "@/lib/user-roles";

export default function ClubPushBootstrap() {
  const { user, profile, ready, loadingProfile } = useAuth();

  useEffect(() => {
    if (!ready || loadingProfile || !user || !canAccessPanel(profile?.rola)) {
      return;
    }

    void ensureWebPushSubscription();
  }, [ready, loadingProfile, user, profile?.rola]);

  return null;
}
