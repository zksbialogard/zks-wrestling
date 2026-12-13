import assert from "node:assert/strict";
import { test } from "node:test";

import { pickNextPublicEvent } from "./next-public-event";

const events = [
  { id: "past", event_date: "2026-01-02" },
  { id: "later", event_date: "2026-06-10" },
  { id: "next", event_date: "2026-03-01" },
];

test("najbliższe zawody to pierwszy termin od dziś", () => {
  assert.equal(pickNextPublicEvent(events, "2026-02-01")?.id, "next");
  assert.equal(pickNextPublicEvent(events, "2026-03-01")?.id, "next");
});

test("brak przyszłych zawodów nie tworzy linijki", () => {
  assert.equal(pickNextPublicEvent(events, "2026-12-01"), null);
});

test("zawody trwają do ostatniego dnia, a po nim znikają", () => {
  const running = [
    { id: "weekend", event_date: "2026-12-12", end_date: "2026-12-14" },
    { id: "done", event_date: "2026-12-01", end_date: "2026-12-02" },
  ];

  assert.equal(pickNextPublicEvent(running, "2026-12-13")?.id, "weekend");
  assert.equal(pickNextPublicEvent(running, "2026-12-15"), null);
});
