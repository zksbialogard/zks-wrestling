"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

import {
  activatePwaUpdate,
  subscribeToPwaUpdates,
} from "@/lib/pwa-update";

async function announceAppUpdate() {
  try {
    const versionResponse = await fetch("/api/app-version", { cache: "no-store" });
    if (!versionResponse.ok) return;

    const { version } = (await versionResponse.json()) as { version?: string };
    if (!version || version === "dev") return;

    await fetch("/api/app-update/announce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version }),
    });
  } catch {
    // ignore — powiadomienie ogłasza serwer z deduplikacją
  }
}

export default function PwaUpdatePrompt() {
  const [visible, setVisible] = useState(false);
  const announcedRef = useRef(false);

  useEffect(() => {
    return subscribeToPwaUpdates(() => {
      setVisible(true);

      if (announcedRef.current) return;
      announcedRef.current = true;
      void announceAppUpdate();
    });
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[900] p-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="pointer-events-auto zks-card mx-auto flex max-w-md items-center gap-3 border-zks-gold-mid/40 p-3 shadow-gold-glow-sm">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/[0.04] text-zks-gold-mid ring-1 ring-inset ring-zks-gold-mid/35">
          <RefreshCw className="h-4 w-4" strokeWidth={2.25} />
        </div>

        <p className="min-w-0 flex-1 font-[family-name:var(--font-heading)] text-xs font-bold uppercase leading-snug text-white sm:text-sm">
          Dostępna nowa wersja aplikacji
        </p>

        <button
          type="button"
          onClick={activatePwaUpdate}
          className="zks-btn-primary shrink-0 px-4 py-2 text-xs"
        >
          Odśwież
        </button>
      </div>
    </div>
  );
}
