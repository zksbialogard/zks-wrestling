"use client";

import { AuthProvider } from "@/components/auth/AuthProvider";
import AppVisitRecorder from "@/components/analytics/AppVisitRecorder";
import ClubPushBootstrap from "@/components/notifications/ClubPushBootstrap";
import IncomingNotificationWatcher from "@/components/notifications/IncomingNotificationWatcher";
import { PwaInstallProvider } from "@/components/pwa/PwaInstallProvider";

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <AppVisitRecorder />
      <IncomingNotificationWatcher />
      <ClubPushBootstrap />
      <PwaInstallProvider>{children}</PwaInstallProvider>
    </AuthProvider>
  );
}
