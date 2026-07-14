"use client";

import type { DailyVisitEntry } from "@/lib/daily-visits-utils";

type Props = {
  history: DailyVisitEntry[];
  loading?: boolean;
};

export default function DailyVisitsHistory({ history, loading = false }: Props) {
  return (
    <div className="zks-card overflow-hidden">
      <div className="border-b border-zks-gold-mid/20 px-5 py-4 sm:px-6">
        <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          Odwiedziny aplikacji — ostatnie 7 dni
        </h3>
        <p className="mt-1 text-sm text-zks-text-muted">
          Łączna liczba wejść do aplikacji w poszczególnych dniach.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-zks-gold-mid/15 text-left text-xs uppercase tracking-wide text-zks-gold-mid">
              <th className="px-5 py-3 font-medium sm:px-6">Dzień</th>
              <th className="px-5 py-3 text-right font-medium sm:px-6">Wejścia</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={2} className="px-5 py-8 text-center text-zks-text-muted sm:px-6">
                  Ładowanie...
                </td>
              </tr>
            ) : (
              history.map((entry) => (
                <tr
                  key={entry.date}
                  className={`border-b border-zks-gold-mid/10 ${
                    entry.isToday ? "bg-zks-gold/5" : ""
                  }`}
                >
                  <td className="px-5 py-3 text-zks-text sm:px-6">
                    {entry.dateLabel}
                    {entry.isToday ? (
                      <span className="ml-2 text-xs uppercase tracking-wide text-zks-gold-bright">
                        dziś
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-right font-[family-name:var(--font-heading)] text-lg font-bold text-zks-gold-bright sm:px-6">
                    {entry.count}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
