export function pickNextPublicEvent<T extends { event_date: string }>(
  events: T[],
  todayKey: string
): T | null {
  const upcoming = events
    .filter((event) => event.event_date.slice(0, 10) >= todayKey)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  return upcoming[0] ?? null;
}
