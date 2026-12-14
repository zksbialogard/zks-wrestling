import assert from "node:assert/strict";
import { test } from "node:test";

import { buildEveOfStartCard, meetingTimeFromNotes } from "./eve-of-start";

test("karta przed startem jest wieczór wcześniej i ma wagę", () => {
  const card = buildEveOfStartCard({
    todayKey: "2026-12-14",
    events: [
      {
        id: "e1",
        title: "Puchar",
        event_date: "2026-12-15",
        location: "Hala",
        notes: "Zbiórka 7:30 pod halą",
      },
    ],
    registrations: [
      { eventId: "e1", childName: "Anna Nowak", weight: "46", status: "approved" },
      { eventId: "e1", childName: "Jan Kowalski", weight: "50", status: "rejected" },
    ],
  });

  assert.equal(card?.meetingTime, "07:30");
  assert.equal(card?.address, "Hala");
  assert.deepEqual(card?.weights, [{ name: "Anna Nowak", weight: "46" }]);
  assert.equal(card?.packing.length, 3);
});

test("dzień zawodów i brak zgłoszenia nie pokazują karty", () => {
  assert.equal(meetingTimeFromNotes("bez godziny"), null);
  assert.equal(
    buildEveOfStartCard({
      todayKey: "2026-12-15",
      events: [
        { id: "e1", title: "Puchar", event_date: "2026-12-15", location: "Hala" },
      ],
      registrations: [
        { eventId: "e1", childName: "Anna Nowak", weight: "46", status: "approved" },
      ],
    }),
    null
  );
});
