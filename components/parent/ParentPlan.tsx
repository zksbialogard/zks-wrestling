"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PanelLoadingState, PanelPage, PanelPageHeader, PanelSection } from "@/components/layout/PanelLayout";
import { fetchMyCompetitionResults } from "@/lib/competition-results-client";
import { formatAthletePlaces, type AthletePlace } from "@/lib/event-card";
import { formatEventDateRange, getEventRegistrationStatus } from "@/lib/event-utils";
import { fetchEvents, type Event } from "@/lib/events";
import { fetchMyRegistrations, type RegistrationItem } from "@/lib/registrations-client";

import ParentTrainings from "./ParentTrainings";

function isUpcoming(event: Event) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(event.event_date);
  eventDate.setHours(0, 0, 0, 0);
  return eventDate >= today;
}

export default function ParentPlan() {
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [results, setResults] = useState<
    Array<{ eventId: string; title: string; places: AthletePlace[] }>
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [eventList, registrationList, resultList] = await Promise.all([
          fetchEvents(),
          fetchMyRegistrations().catch(() => [] as RegistrationItem[]),
          fetchMyCompetitionResults().catch(
            () =>
              [] as Array<{
                event_id: string;
                event_title: string;
                athlete_name: string;
                place?: number | null;
              }>
          ),
        ]);

        const grouped = new Map<string, { title: string; places: AthletePlace[] }>();

        for (const item of resultList) {
          const current = grouped.get(item.event_id) ?? {
            title: item.event_title,
            places: [],
          };
          current.places.push({ athleteName: item.athlete_name, place: item.place });
          grouped.set(item.event_id, current);
        }

        if (!cancelled) {
          setEvents(eventList.filter(isUpcoming));
          setRegistrations(registrationList);
          setResults(
            [...grouped.entries()]
              .map(([eventId, value]) => ({ eventId, title: value.title, places: value.places }))
              .filter((item) => formatAthletePlaces(item.places))
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PanelPage>
      <PanelPageHeader
        title="Plan"
        description="Najbliższe zawody i treningi dzieci w jednym miejscu."
      />

      <PanelSection title="Zawody" description="Starty klubu i zgłoszenia Twoich dzieci.">
        {loading ? (
          <PanelLoadingState label="Ładowanie zawodów..." />
        ) : events.length === 0 ? (
          <div className="zks-card zks-card-pad text-sm text-zks-text-muted">
            Brak nadchodzących zawodów.{" "}
            <Link href="/kalendarz-imprez" className="text-zks-gold-bright underline">
              Otwórz terminarz
            </Link>
            .
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {events.map((event) => {
              const names = registrations
                .filter((item) => item.event_id === event.id && item.status !== "rejected")
                .map((item) => `${item.child_name} ${item.child_surname}`);
              const open = getEventRegistrationStatus(event) === "open";

              return (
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
                  <p className="mt-2 text-sm text-zks-gold-mid">
                    {names.length > 0
                      ? `Zgłoszone: ${names.join(", ")}`
                      : open
                        ? "Zgłoś dziecko"
                        : "Zapisy zamknięte"}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </PanelSection>

      {results.length > 0 ? (
        <PanelSection title="Wyniki" description="Miejsca Twoich dzieci na ostatnich startach.">
          <div className="flex flex-col gap-3">
            {results.map((item) => (
              <Link
                key={item.eventId}
                href={`/zawody/${item.eventId}`}
                className="zks-card zks-card-pad block transition hover:border-zks-gold-mid/50"
              >
                <p className="font-[family-name:var(--font-heading)] text-lg font-bold text-white">
                  {item.title}
                </p>
                <p className="mt-2 text-sm text-zks-gold-mid">{formatAthletePlaces(item.places)}</p>
              </Link>
            ))}
          </div>
        </PanelSection>
      ) : null}

      <ParentTrainings embedded />
    </PanelPage>
  );
}
