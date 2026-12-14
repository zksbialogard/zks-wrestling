"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import CompetitionResultsList from "@/components/events/CompetitionResultsList";
import { facebookEventPath } from "@/lib/facebook-event-slug";
import type { FacebookEventResults } from "@/lib/facebook-results-types";
import { searchResultEvents } from "@/lib/results-search";

type Props = {
  events: FacebookEventResults[];
  year: number;
};

export default function ResultsAthleteSearch({ events, year }: Props) {
  const [query, setQuery] = useState("");
  const found = useMemo(() => searchResultEvents(events, query), [events, query]);
  const visible = found.map((item) => item.event);
  const matchesByPath = Object.fromEntries(
    found
      .filter((item) => item.matches.length > 0)
      .map((item) => [
        facebookEventPath(item.event.event_title, item.event.event_date),
        item.matches,
      ])
  );
  const searching = query.trim().length >= 2;

  return (
    <div className="flex flex-col gap-4">
      <label className="zks-card mx-auto flex w-full max-w-3xl items-center gap-3 rounded-2xl px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-zks-gold-mid" strokeWidth={2.25} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nazwisko albo imię"
          aria-label="Znajdź zawodnika"
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zks-text-muted"
        />
      </label>
      <CompetitionResultsList
        events={visible}
        year={year}
        matchesByPath={matchesByPath}
        emptyLabel={searching ? "Nie ma takiego zawodnika w tym sezonie." : undefined}
      />
    </div>
  );
}
