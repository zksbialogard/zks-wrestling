import { formatEventDate, isEventStillListed } from "./event-utils";
import { isOnStartList } from "./registration-types";

const MONTHS = [
  "styczeń",
  "luty",
  "marzec",
  "kwiecień",
  "maj",
  "czerwiec",
  "lipiec",
  "sierpień",
  "wrzesień",
  "październik",
  "listopad",
  "grudzień",
];

export type PeopleDirectoryPerson = {
  id: string;
  name: string;
  parentName?: string;
  phone?: string;
  unpaidLabel?: string;
  nextStart?: string;
};

export type PeopleDirectoryInput = {
  parents: {
    uid: string;
    imie?: string;
    nazwisko?: string;
    telefon?: string;
  }[];
  fees: {
    parent_uid?: string | null;
    child_name: string;
    child_surname: string;
    status: string;
    period_month: string;
  }[];
  registrations: {
    parent_uid: string;
    child_name: string;
    child_surname: string;
    status: string;
    event_id: string;
  }[];
  events: {
    id: string;
    title: string;
    event_date: string;
    end_date?: string | null;
  }[];
  today?: string;
};

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function childKey(name: string, surname: string) {
  return fold(`${name} ${surname}`).replace(/\s+/g, " ").trim();
}

function monthLabel(period: string) {
  const [year, month] = period.split("-");
  const index = Number(month) - 1;
  const name = MONTHS[index] || period;
  return `${name} ${year}`;
}

function unpaidLabel(months: string[]) {
  if (!months.length) {
    return undefined;
  }

  const oldest = [...months].sort()[0];
  if (months.length === 1) {
    return `Składka za ${monthLabel(oldest)}`;
  }

  return `Nieopłacone od ${monthLabel(oldest)}`;
}

export function phoneCallHref(phone?: string) {
  const digits = (phone || "").replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length < 9) {
    return null;
  }

  return `tel:${digits}`;
}

export function buildPeopleDirectory(input: PeopleDirectoryInput): PeopleDirectoryPerson[] {
  const phones = new Map<string, string>();
  const parentNames = new Map<string, string>();

  for (const parent of input.parents) {
    const name = `${parent.imie || ""} ${parent.nazwisko || ""}`.trim();
    if (name) {
      parentNames.set(parent.uid, name);
    }
    if (parent.telefon?.trim()) {
      phones.set(parent.uid, parent.telefon.trim());
    }
  }

  const people = new Map<
    string,
    {
      name: string;
      parentUid: string;
      parentName?: string;
      months: string[];
      next?: { date: string; title: string };
    }
  >();

  const ensure = (parentUid: string, name: string, surname: string) => {
    const key = `${parentUid}:${childKey(name, surname)}`;
    const existing = people.get(key);
    if (existing) {
      return existing;
    }

    const created = {
      name: `${name} ${surname}`.trim(),
      parentUid,
      parentName: parentNames.get(parentUid),
      months: [] as string[],
      next: undefined as { date: string; title: string } | undefined,
    };
    people.set(key, created);
    return created;
  };

  for (const fee of input.fees) {
    if (!fee.parent_uid) {
      continue;
    }
    if (fee.status !== "due" && fee.status !== "overdue") {
      continue;
    }

    const person = ensure(fee.parent_uid, fee.child_name, fee.child_surname);
    person.months.push(fee.period_month);
  }

  const eventsById = new Map(input.events.map((event) => [event.id, event]));

  for (const registration of input.registrations) {
    const person = ensure(
      registration.parent_uid,
      registration.child_name,
      registration.child_surname
    );

    if (!isOnStartList(registration.status)) {
      continue;
    }

    const event = eventsById.get(registration.event_id);
    if (!event || !isEventStillListed(event, input.today)) {
      continue;
    }

    const date = event.event_date.slice(0, 10);
    if (!person.next || date < person.next.date) {
      person.next = { date, title: event.title };
    }
  }

  for (const parent of input.parents) {
    const linked = Array.from(people.values()).some((person) => person.parentUid === parent.uid);
    if (linked) {
      continue;
    }

    const name = parentNames.get(parent.uid);
    if (!name && !phones.get(parent.uid)) {
      continue;
    }

    people.set(`parent:${parent.uid}`, {
      name: name || "Rodzic",
      parentUid: parent.uid,
      months: [],
      next: undefined,
    });
  }

  return Array.from(people.values())
    .map((person) => ({
      id: `${person.parentUid}:${fold(person.name)}`,
      name: person.name,
      parentName: person.parentName,
      phone: phones.get(person.parentUid),
      unpaidLabel: unpaidLabel(person.months),
      nextStart: person.next
        ? `${person.next.title} · ${formatEventDate(person.next.date)}`
        : undefined,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pl"));
}

export function searchPeopleDirectory(people: PeopleDirectoryPerson[], query: string) {
  const needle = fold(query.trim());
  if (needle.length < 2) {
    return [];
  }

  return people
    .filter((person) => {
      const haystack = fold(`${person.name} ${person.parentName || ""} ${person.phone || ""}`);
      return haystack.includes(needle);
    })
    .slice(0, 8);
}
