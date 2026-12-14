"use client";

import { useEffect, useState } from "react";

import { dateKeyInWarsaw } from "@/lib/date-utils";
import { adminEventsEmptyCopy, eventsForAdminList } from "@/lib/admin-events-view";
import { fetchEvents, type Event } from "@/lib/events";
import { fetchRegistrationCounts } from "@/lib/registrations-client";

import EventHeader from "./EventHeader";
import EventFilters from "./EventFilters";
import EventsTable from "./EventsTable";

type AdminEventsPageProps = {
  initialEvents: Event[];
  moderatorMode?: boolean;
};

export default function AdminEventsPage({
  initialEvents,
  moderatorMode = false,
}: AdminEventsPageProps) {
  const todayKey = dateKeyInWarsaw();
  const opening = eventsForAdminList(initialEvents, todayKey, true, false);
  const [events, setEvents] = useState(initialEvents);
  const [showFinished, setShowFinished] = useState(opening.openFinished);
  const [olderSeasons, setOlderSeasons] = useState(false);
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, number>>({});
  const view = eventsForAdminList(events, todayKey, showFinished, olderSeasons);
  const emptyCopy = adminEventsEmptyCopy(events.length, view.upcoming.length);

  useEffect(() => {
    async function loadCounts() {
      if (moderatorMode || !initialEvents.length) {
        return;
      }

      try {
        const counts = await fetchRegistrationCounts(initialEvents.map((event) => event.id));
        setRegistrationCounts(counts);
      } catch {
        setRegistrationCounts({});
      }
    }

    loadCounts();
  }, [initialEvents, moderatorMode]);

  const handleDeleted = (id: string) => {
    setEvents((prev) => prev.filter((event) => event.id !== id));
  };

  const handleUpdated = (updated: Event) => {
    setEvents((prev) =>
      prev.map((event) => (event.id === updated.id ? updated : event))
    );
  };

  const handleCreated = async () => {
    const data = await fetchEvents();
    setEvents(data);

    if (moderatorMode) {
      return;
    }

    try {
      const counts = await fetchRegistrationCounts(data.map((event) => event.id));
      setRegistrationCounts(counts);
    } catch {
      setRegistrationCounts({});
    }
  };

  return (
    <div className="space-y-8">
      <EventHeader onCreated={handleCreated} moderatorMode={moderatorMode} />
      <EventFilters />
      {view.finished.length > 0 ? (
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setShowFinished((value) => !value)}
            className="text-sm text-zks-gold-bright"
          >
            {showFinished ? "Ukryj zakończone" : `Zakończone (${view.finished.length})`}
          </button>
          {showFinished && view.upcoming.length === 0 && view.seasonYear ? (
            <p className="zks-label">Sezon {view.seasonYear}</p>
          ) : null}
          {showFinished && view.olderCount > 0 ? (
            <button
              type="button"
              onClick={() => setOlderSeasons((value) => !value)}
              className="text-sm text-zks-text-muted"
            >
              {olderSeasons ? "Tylko ostatni sezon" : `Wcześniejsze sezony (${view.olderCount})`}
            </button>
          ) : null}
        </div>
      ) : null}
      <EventsTable
        events={view.events}
        registrationCounts={registrationCounts}
        onDeleted={handleDeleted}
        onUpdated={handleUpdated}
        moderatorMode={moderatorMode}
        emptyTitle={emptyCopy.title}
        emptyDescription={emptyCopy.description}
      />
    </div>
  );
}
