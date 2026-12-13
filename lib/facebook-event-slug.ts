import { buildFacebookEventGroupKey } from "./facebook-event-utils";
import type { FacebookEventResults } from "./facebook-results-types";

export function facebookEventSlug(title: string, eventDate?: string | null) {
  return buildFacebookEventGroupKey(title, eventDate).replaceAll("::", "--").replaceAll("+", "~");
}

export function facebookEventPath(title: string, eventDate?: string | null) {
  return `/zawody/wyniki-zawodow/${facebookEventSlug(title, eventDate)}`;
}

export function findFacebookEventBySlug(events: FacebookEventResults[], slug: string) {
  const decoded = decodeURIComponent(slug);
  return (
    events.find((event) => facebookEventSlug(event.event_title, event.event_date) === decoded) ||
    null
  );
}

export function resultCountLabel(count: number) {
  if (count === 1) return "1 miejsce";

  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} miejsca`;
  }

  return `${count} miejsc`;
}

export function groupResultsByPlace<T extends { place?: number | null; athlete_name: string }>(
  results: T[]
) {
  const groups = new Map<number, T[]>();

  for (const result of results) {
    const place = result.place && result.place > 0 ? result.place : 99;
    const list = groups.get(place) || [];
    list.push(result);
    groups.set(place, list);
  }

  return [...groups.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([place, items]) => ({
      place,
      results: [...items].sort((left, right) =>
        left.athlete_name.localeCompare(right.athlete_name, "pl")
      ),
    }));
}
