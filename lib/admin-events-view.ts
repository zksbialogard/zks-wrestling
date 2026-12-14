import { isEventStillListed } from "./event-utils";

type DatedEvent = {
  event_date: string;
  end_date?: string | null;
  season?: number | null;
};

export function seasonYearOf(event: DatedEvent) {
  if (event.season && event.season > 1900) {
    return event.season;
  }

  const year = Number(event.event_date.slice(0, 4));
  return Number.isFinite(year) ? year : 0;
}

export function splitAdminEvents<T extends DatedEvent>(events: T[], todayKey: string) {
  const upcoming = events.filter((event) => isEventStillListed(event, todayKey));
  const finished = events.filter((event) => !isEventStillListed(event, todayKey));
  const seasonYear = finished.reduce((best, event) => Math.max(best, seasonYearOf(event)), 0) || null;

  return {
    upcoming,
    finished,
    seasonYear,
    openFinished: upcoming.length === 0 && finished.length > 0,
  };
}

export function eventsForAdminList<T extends DatedEvent>(
  events: T[],
  todayKey: string,
  showFinished: boolean,
  olderSeasons: boolean
) {
  const split = splitAdminEvents(events, todayKey);
  const latest = split.seasonYear
    ? split.finished.filter((event) => seasonYearOf(event) === split.seasonYear)
    : [];
  const olderCount = split.finished.length - latest.length;

  if (!showFinished) {
    return { ...split, olderCount, events: split.upcoming };
  }

  if (split.upcoming.length === 0 && !olderSeasons) {
    const seasonEvents = [...latest].sort((a, b) => b.event_date.localeCompare(a.event_date));
    return { ...split, olderCount, events: seasonEvents };
  }

  const finished = [...split.finished].sort((a, b) => b.event_date.localeCompare(a.event_date));
  return { ...split, olderCount, events: [...split.upcoming, ...finished] };
}

export function adminEventsEmptyCopy(total: number, upcoming: number) {
  if (total === 0) {
    return {
      title: "Brak zawodów",
      description: "Dodaj pierwsze zawody klikając „Dodaj zawody”.",
    };
  }

  if (upcoming === 0) {
    return {
      title: "Brak nadchodzących zawodów",
      description: "Ostatni sezon jest na liście zakończonych.",
    };
  }

  return {
    title: "Brak zawodów na tej liście",
    description: "Zmień filtr albo dodaj nowy start.",
  };
}
