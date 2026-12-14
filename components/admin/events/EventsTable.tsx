"use client";

import { useState } from "react";

import type { Event } from "@/lib/events";

import EditEventModal from "./EditEventModal";
import NotifyEventModal from "./NotifyEventModal";
import EventRow, { EventItem } from "./EventRow";

interface EventsTableProps {
  events: EventItem[];
  registrationCounts?: Record<string, number>;
  onDeleted: (id: string) => void;
  onUpdated: (event: Event) => void;
  moderatorMode?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export default function EventsTable({
  events,
  registrationCounts = {},
  onDeleted,
  onUpdated,
  moderatorMode = false,
  emptyTitle = "Brak zawodów",
  emptyDescription = "Dodaj pierwsze zawody klikając „Dodaj zawody”.",
}: EventsTableProps) {
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [notifying, setNotifying] = useState<EventItem | null>(null);

  if (!events.length) {
    return (
      <div className="zks-card p-10 text-center">
        <h2 className="text-xl font-bold text-white">{emptyTitle}</h2>
        <p className="mt-3 text-sm text-zks-text-muted">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {events.map((event) => (
          <EventRow
            key={event.id}
            event={event}
            entries={registrationCounts[event.id] || 0}
            onEdit={(item) => setEditing(item)}
            onNotify={(item) => setNotifying(item)}
            onDeleted={onDeleted}
            moderatorMode={moderatorMode}
          />
        ))}
      </div>

      <EditEventModal
        open={Boolean(editing)}
        event={editing}
        onClose={() => setEditing(null)}
        onUpdated={onUpdated}
      />

      <NotifyEventModal
        open={Boolean(notifying)}
        event={notifying}
        onClose={() => setNotifying(null)}
      />
    </>
  );
}
