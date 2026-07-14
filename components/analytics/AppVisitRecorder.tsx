"use client";

import { useEffect } from "react";

import { todayDateKey } from "@/lib/daily-visits-utils";

export default function AppVisitRecorder() {
  useEffect(() => {
    const today = todayDateKey();
    const storageKey = `zks-app-visit-${today}`;

    if (sessionStorage.getItem(storageKey)) {
      return;
    }

    sessionStorage.setItem(storageKey, "1");

    void fetch("/api/app-visits", { method: "POST" }).catch(() => {
      sessionStorage.removeItem(storageKey);
    });
  }, []);

  return null;
}
