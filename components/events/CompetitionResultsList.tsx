import Link from "next/link";
import { ChevronRight, Trophy } from "lucide-react";

import type { FacebookEventResults } from "@/lib/facebook-results-types";
import { facebookEventPath, resultCountLabel } from "@/lib/facebook-event-slug";
import { formatEventDate } from "@/lib/event-utils";

type Props = {
  events: FacebookEventResults[];
  year: number;
  matchesByPath?: Record<string, string[]>;
  emptyLabel?: string;
};

export default function CompetitionResultsList({
  events,
  year,
  matchesByPath = {},
  emptyLabel,
}: Props) {
  if (events.length === 0) {
    return (
      <div className="zks-card mx-auto max-w-2xl rounded-2xl p-8 text-center text-zks-text-muted">
        {emptyLabel ||
          `Wyniki z ${year} roku pojawią się tutaj po synchronizacji z profilem klubu na Facebooku.`}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <p className="zks-label text-center">Sezon {year}</p>

      {events.map((event) => {
        const path = facebookEventPath(event.event_title, event.event_date);
        const matches = matchesByPath[path] || [];

        return (
        <Link
          key={path}
          href={path}
          className="zks-card flex items-center gap-4 rounded-2xl p-5 text-left sm:p-6"
        >
          <Trophy className="h-6 w-6 shrink-0 text-zks-gold-bright" />
          <span className="min-w-0 flex-1">
            <span className="block font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white sm:text-xl">
              {event.event_title}
            </span>
            <span className="mt-1 block text-sm text-zks-text-muted">
              {event.event_date ? formatEventDate(event.event_date) : "Data w trakcie uzupełniania"}
              {event.location ? ` · ${event.location}` : ""}
              {` · ${resultCountLabel(event.results.length)}`}
            </span>
            {matches.length > 0 ? (
              <span className="mt-2 block text-sm text-zks-gold-bright">
                {matches.join(", ")}
              </span>
            ) : null}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-zks-gold-bright">
            Czytaj
            <ChevronRight className="h-4 w-4" />
          </span>
        </Link>
        );
      })}
    </div>
  );
}
