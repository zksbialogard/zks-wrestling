"use client";

import AdminSectionHub from "@/components/admin/AdminSectionHub";
import { useAuth } from "@/components/auth/AuthProvider";
import { ADMIN_PLAN_LINKS, ADMIN_PLAN_LINKS_LIMITED } from "@/lib/admin-nav";
import { isLimitedStaffRole } from "@/lib/user-roles";

export default function AdminPlanPage() {
  const { profile } = useAuth();
  const limited = isLimitedStaffRole(profile?.rola);

  return (
    <AdminSectionHub
      title="Plan"
      description={
        limited
          ? "Zawody klubu. Składki i lista ludzi zostają u administratora."
          : "Treningi i zawody. Lista dzieci oraz miejsca są przy starcie."
      }
      items={limited ? ADMIN_PLAN_LINKS_LIMITED : ADMIN_PLAN_LINKS}
    />
  );
}
