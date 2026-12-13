import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildPeopleDirectory,
  phoneCallHref,
  searchPeopleDirectory,
} from "./people-directory";

const directory = buildPeopleDirectory({
  today: "2026-12-13",
  parents: [{ uid: "p1", imie: "Ewa", nazwisko: "Nowak", telefon: "500 100 200" }],
  fees: [
    {
      parent_uid: "p1",
      child_name: "Anna",
      child_surname: "Nowak",
      status: "due",
      period_month: "2026-11",
    },
    {
      parent_uid: "p1",
      child_name: "Anna",
      child_surname: "Nowak",
      status: "overdue",
      period_month: "2026-10",
    },
  ],
  registrations: [
    {
      parent_uid: "p1",
      child_name: "Anna",
      child_surname: "Nowak",
      status: "approved",
      event_id: "later",
    },
    {
      parent_uid: "p1",
      child_name: "Anna",
      child_surname: "Nowak",
      status: "pending",
      event_id: "soon",
    },
  ],
  events: [
    { id: "soon", title: "Puchar", event_date: "2026-12-20" },
    { id: "later", title: "Memoriał", event_date: "2027-01-10" },
    { id: "past", title: "Stare", event_date: "2026-01-01" },
  ],
});

test("kartoteka łączy telefon, zaległość i najbliższy zapis", () => {
  assert.equal(directory.length, 1);
  assert.equal(directory[0]?.name, "Anna Nowak");
  assert.equal(directory[0]?.phone, "500 100 200");
  assert.equal(directory[0]?.unpaidLabel, "Nieopłacone od październik 2026");
  assert.match(directory[0]?.nextStart || "", /^Puchar · /);
});

test("rodzic bez dziecka też jest pod swoim nazwiskiem", () => {
  const people = buildPeopleDirectory({
    parents: [{ uid: "p2", imie: "Marek", nazwisko: "Lis", telefon: "600 200 300" }],
    fees: [],
    registrations: [],
    events: [],
  });

  assert.equal(people[0]?.name, "Marek Lis");
  assert.equal(searchPeopleDirectory(people, "lis").length, 1);
});

test("szukanie nazwiska zwraca tę osobę, a krótki wpis nic", () => {
  assert.equal(searchPeopleDirectory(directory, "now").length, 1);
  assert.equal(searchPeopleDirectory(directory, "ewa").length, 1);
  assert.equal(searchPeopleDirectory(directory, "n").length, 0);
  assert.equal(phoneCallHref("500 100 200"), "tel:500100200");
  assert.equal(phoneCallHref("12"), null);
});
