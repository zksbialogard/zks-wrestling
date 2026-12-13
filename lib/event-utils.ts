import { dateKeyInWarsaw } from "./date-utils";
import type { Event } from "./events";

export type EventRegistrationStatus = "open" | "closed" | "finished";

function calendarDateFromKey(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function eventLastDayKey(event: { event_date: string; end_date?: string | null }) {
  const start = event.event_date.slice(0, 10);
  const end = event.end_date?.slice(0, 10) || "";
  return end >= start ? end : start;
}

export function isEventStillListed(
  event: { event_date: string; end_date?: string | null },
  todayKey = dateKeyInWarsaw()
) {
  return eventLastDayKey(event) >= todayKey;
}

export function getEventRegistrationStatus(
  event: Event,
  todayKey = dateKeyInWarsaw()
): EventRegistrationStatus {
  const lastDay = eventLastDayKey(event);

  if (!isEventRegistrationEnabled(event)) {
    return lastDay < todayKey ? "finished" : "closed";
  }

  if (lastDay < todayKey) {
    return "finished";
  }

  if (event.registration_deadline.slice(0, 10) < todayKey) {
    return "closed";
  }

  return "open";
}

export function formatEventDate(value: string) {
  return calendarDateFromKey(value).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatEventDateRange(eventDate: string, endDate?: string | null) {
  const start = eventDate.slice(0, 10);
  const end = endDate?.slice(0, 10);

  if (!end || end === start || end < start) {
    return formatEventDate(eventDate);
  }

  return `${formatEventDate(eventDate)} – ${formatEventDate(endDate!)}`;
}

export function isEventRegistrationEnabled(event: Event): boolean {
  if (event.registrations_enabled === true) {
    return true;
  }

  if (event.registrations_enabled === false) {
    return false;
  }

  return event.event_type !== "zgrupowanie";
}
