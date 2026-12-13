"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { latestResultForNames, type LatestResultHighlight } from "@/lib/latest-result";

export default function LatestResultCard({ names }: { names: string[] }) {
  const [result, setResult] = useState<LatestResultHighlight | null>(null);
  const key = names.filter(Boolean).join("|");

  useEffect(() => {
    if (!key) {
      setResult(null);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/competition-results");
        const payload = await response.json();
        if (cancelled || !response.ok) {
          return;
        }

        setResult(latestResultForNames(payload.results || [], key.split("|")));
      } catch {
        if (!cancelled) {
          setResult(null);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (!result) {
    return null;
  }

  return (
    <Link
      href={result.href}
      className="zks-card zks-card-pad block border-zks-gold-bright/40 bg-zks-gold/5 transition hover:border-zks-gold-mid/50"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zks-gold-mid">Ostatni wynik</p>
      <h2 className="mt-1 font-[family-name:var(--font-heading)] text-xl font-bold text-white">
        {result.name}, {result.placeLabel} — {result.eventTitle}
      </h2>
      <span className="mt-4 inline-flex items-center gap-2 text-sm text-zks-gold-bright">
        Zobacz wynik
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}
