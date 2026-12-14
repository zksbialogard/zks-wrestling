export const START_PACKING = [
  "Strój zapaśniczy i obuwie na matę",
  "Dokument tożsamości",
  "Woda i przekąska",
];

export function addDaysToDateKey(dateKey: string, days: number) {
  const [year, month, day] = dateKey.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`;
}

export function meetingTimeFromNotes(notes?: string | null) {
  const match = notes?.match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
  if (!match) {
    return null;
  }

  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

type EveEvent = {
  id: string;
  title: string;
  event_date: string;
  location: string;
  notes?: string | null;
};

type EveRegistration = {
  eventId: string;
  childName: string;
  weight: string;
  status: string;
};

export function buildEveOfStartCard(input: {
  todayKey: string;
  events: EveEvent[];
  registrations: EveRegistration[];
}) {
  const tomorrow = addDaysToDateKey(input.todayKey, 1);
  const event = input.events
    .filter((item) => item.event_date.slice(0, 10) === tomorrow)
    .sort((a, b) => a.event_date.localeCompare(b.event_date))[0];

  if (!event) {
    return null;
  }

  const weights = input.registrations
    .filter(
      (item) =>
        item.eventId === event.id && item.status !== "rejected" && item.weight.trim()
    )
    .map((item) => ({
      name: item.childName,
      weight: item.weight.trim(),
    }));

  if (weights.length === 0) {
    return null;
  }

  return {
    eventId: event.id,
    title: event.title,
    address: event.location,
    meetingTime: meetingTimeFromNotes(event.notes),
    weights,
    packing: START_PACKING,
  };
}
