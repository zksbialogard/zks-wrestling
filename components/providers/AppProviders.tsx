"use client";

import { AuthProvider } from "@/components/auth/AuthProvider";
import AppVisitRecorder from "@/components/analytics/AppVisitRecorder";
import { PwaInstallProvider } from "@/components/pwa/PwaInstallProvider";

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <AppVisitRecorder />
      <PwaInstallProvider>{children}</PwaInstallProvider>
    </AuthProvider>
  );
}
