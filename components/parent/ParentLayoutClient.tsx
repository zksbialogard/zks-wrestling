"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import { PanelAlerts, PanelMain } from "@/components/layout/PanelLayout";
import ParentHeader from "@/components/parent/ParentHeader";
import ParentNav from "@/components/parent/ParentNav";
import ParentPushBootstrap from "@/components/parent/ParentPushBootstrap";
import PushPrompt from "@/components/parent/PushPrompt";
import TrainingGroupBanner from "@/components/parent/TrainingGroupBanner";

export default function ParentLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requireRole="rodzic">
      <div className="admin-shell flex min-h-screen bg-zks-black text-white">
        <ParentPushBootstrap />
        <ParentNav />
        <div className="flex min-w-0 flex-1 flex-col">
          <ParentHeader />
          <PanelMain>
            <PanelAlerts>
              <PushPrompt role="rodzic" />
              <TrainingGroupBanner />
            </PanelAlerts>
            {children}
          </PanelMain>
        </div>
      </div>
    </AuthGuard>
  );
}
