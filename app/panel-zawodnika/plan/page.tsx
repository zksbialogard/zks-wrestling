"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { PanelLoadingState, PanelPage, PanelPageHeader, PanelSection } from "@/components/layout/PanelLayout";
import TrainingWeekSchedule from "@/components/training/TrainingWeekSchedule";
import { formatEventDateRange } from "@/lib/event-utils";
import { fetchEvents, type Event } from "@/lib/events";
import { fetchTrainingExceptions } from "@/lib/training-exceptions-client";
import type { TrainingException } from "@/lib/training-exceptions-db";
import { getTrainingGroupLabel, isTrainingGroupId, type TrainingGroupId } from "@/lib/training-groups";

export default function AthletePlanPage() {
  const { profile } = useAuth();
  const groupId = profile?.grupaTreningowa;
  const [events, setEvents] = useState<Event[]>([]);
  const [exceptions, setExceptions] = useState<TrainingException[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingTraining, setLoadingTraining] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      try {
        const data = await fetchEvents();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (!cancelled) {
          setEvents(
            data.filter((event) => {
              const eventDate = new Date(event.event_date);
              eventDate.setHours(0, 0, 0, 0);
              return eventDate >= today;
            })
          );
        }
      } catch {
        if (!cancelled) setEvents([]);
      } finally {
        if (!cancelled) setLoadingEvents(false);
      }
    }

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!groupId || !isTrainingGroupId(groupId)) {
      setLoadingTraining(false);
      return;
    }

    const trainingGroupId: TrainingGroupId = groupId;
    let cancelled = false;

    async function loadTraining() {
      try {
        const monday = new Date();
        const day = monday.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        monday.setDate(monday.getDate() + diff);
        const data = await fetchTrainingExceptions(trainingGroupId, monday.toISOString().slice(0, 10));
        if (!cancelled) setExceptions(data);
      } catch {
        if (!cancelled) setExceptions([]);
      } finally {
        if (!cancelled) setLoadingTraining(false);
      }
    }

    void loadTraining();
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  return (
    <PanelPage>
      <PanelPageHeader
        title="Plan"
        description="Najbliższe zawody i treningi Twojej grupy."
      />

      <PanelSection title="Zawody">
        {loadingEvents ? (
          <PanelLoadingState label="Ładowanie zawodów..." />
        ) : events.length === 0 ? (
          <div className="zks-card zks-card-pad text-sm text-zks-text-muted">
            Brak nadchodzących zawodów.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {events.map((event) => (
              <Link
                key={event.id}
                href={`/zawody/${event.id}`}
                className="zks-card zks-card-pad block transition hover:border-zks-gold-mid/50"
              >
                <p className="font-[family-name:var(--font-heading)] text-lg font-bold text-white">
                  {event.title}
                </p>
                <p className="mt-1 text-sm text-zks-text-muted">
                  {formatEventDateRange(event.event_date, event.end_date)}
                  {event.location ? ` · ${event.location}` : ""}
                </p>
              </Link>
            ))}
          </div>
        )}
      </PanelSection>

      <PanelSection
        title="Treningi"
        description={
          groupId && isTrainingGroupId(groupId)
            ? `Grupa ${getTrainingGroupLabel(groupId)}`
            : "Uzupełnij grupę w profilu."
        }
      >
        {groupId && isTrainingGroupId(groupId) ? (
          <TrainingWeekSchedule
            groupId={groupId}
            exceptions={exceptions}
            loading={loadingTraining}
          />
        ) : (
          <div className="zks-card zks-card-pad text-sm text-zks-text-muted">
            <Link href="/panel-zawodnika/profil" className="text-zks-gold-bright underline">
              Uzupełnij grupę w profilu
            </Link>
            .
          </div>
        )}
      </PanelSection>
    </PanelPage>
  );
}
