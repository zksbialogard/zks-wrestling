"use client";

import { useEffect, useState } from "react";

import { isEventStillListed } from "@/lib/event-utils";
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
  const [events, setEvents] = useState(initialEvents);
  const [showFinished, setShowFinished] = useState(false);
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, number>>({});
  const visibleEvents = showFinished ? events : events.filter((event) => isEventStillListed(event));
  const finishedCount = events.length - events.filter((event) => isEventStillListed(event)).length;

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
      {finishedCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowFinished((value) => !value)}
          className="text-sm text-zks-gold-bright"
        >
          {showFinished ? "Ukryj zakończone" : `Zakończone (${finishedCount})`}
        </button>
      ) : null}
      <EventsTable
        events={visibleEvents}
        registrationCounts={registrationCounts}
        onDeleted={handleDeleted}
        onUpdated={handleUpdated}
        moderatorMode={moderatorMode}
      />
    </div>
  );
}
