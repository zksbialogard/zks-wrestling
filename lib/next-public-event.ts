import { isEventStillListed } from "./event-utils";

export function pickNextPublicEvent<
  T extends { event_date: string; end_date?: string | null },
>(events: T[], todayKey: string): T | null {
  const upcoming = events
    .filter((event) => isEventStillListed(event, todayKey))
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  return upcoming[0] ?? null;
}
