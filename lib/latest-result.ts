import { normalizeAthleteNameKey } from "./athlete-name-utils";
import { facebookEventPath } from "./facebook-event-slug";
import { placeLabel } from "./place-utils";

type ResultEvent = {
  event_title: string;
  event_date?: string | null;
  results: {
    athlete_name: string;
    place?: number | null;
    published?: boolean;
  }[];
};

export type LatestResultHighlight = {
  name: string;
  placeLabel: string;
  eventTitle: string;
  href: string;
};

export function latestResultForNames(events: ResultEvent[], names: string[]) {
  const wanted = new Set(names.map((name) => normalizeAthleteNameKey(name)).filter(Boolean));
  if (!wanted.size) {
    return null;
  }

  const ordered = [...events].sort((a, b) =>
    (b.event_date || "").localeCompare(a.event_date || "")
  );

  for (const event of ordered) {
    const matches = event.results
      .filter(
        (result) =>
          result.published !== false &&
          result.place &&
          result.place > 0 &&
          wanted.has(normalizeAthleteNameKey(result.athlete_name))
      )
      .sort((a, b) => (a.place || 99) - (b.place || 99));

    const best = matches[0];
    if (!best?.place) {
      continue;
    }

    return {
      name: best.athlete_name,
      placeLabel: placeLabel(best.place),
      eventTitle: event.event_title,
      href: facebookEventPath(event.event_title, event.event_date),
    } satisfies LatestResultHighlight;
  }

  return null;
}
