import assert from "node:assert/strict";
import { test } from "node:test";

import { buildCalendarIcs } from "./calendar-ics";

test("zawody bez godziny trafiają jako cały dzień z adresem", () => {
  const ics = buildCalendarIcs({
    title: "Puchar, Bałtyku",
    date: "2026-03-01",
    endDate: "2026-03-01",
    location: "Hala, Białogard",
  });

  assert.match(ics, /SUMMARY:Puchar\\, Bałtyku/);
  assert.match(ics, /DTSTART;VALUE=DATE:20260301/);
  assert.match(ics, /DTEND;VALUE=DATE:20260302/);
  assert.match(ics, /LOCATION:Hala\\, Białogard/);
});

test("trening zapisuje godzinę rozpoczęcia i zakończenia", () => {
  const ics = buildCalendarIcs({
    title: "Trening Grupa Starsza",
    date: "2026-12-15",
    startTime: "17:30",
    endTime: "19:30",
    location: "ul. Kościelna 1, 78-200 Białogard",
  });

  assert.match(ics, /DTSTART:20261215T173000/);
  assert.match(ics, /DTEND:20261215T193000/);
});
