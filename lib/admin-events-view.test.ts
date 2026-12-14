import assert from "node:assert/strict";
import { test } from "node:test";

import { adminEventsEmptyCopy, eventsForAdminList } from "./admin-events-view";

const events = [
  { id: "old", event_date: "2025-06-01", season: 2025 },
  { id: "may", event_date: "2026-05-10", season: 2026 },
  { id: "june", event_date: "2026-06-02", season: 2026 },
];

test("po sezonie lista otwiera ostatni rok, a nie pusty napis", () => {
  const view = eventsForAdminList(events, "2026-12-14", true, false);

  assert.equal(view.openFinished, true);
  assert.equal(view.seasonYear, 2026);
  assert.deepEqual(
    view.events.map((event) => event.id),
    ["june", "may"]
  );
  assert.equal(view.olderCount, 1);
  assert.equal(adminEventsEmptyCopy(3, 0).title, "Brak nadchodzących zawodów");
});

test("nadchodzące zawody zostają na wierzchu", () => {
  const withNext = [...events, { id: "next", event_date: "2026-12-20", season: 2026 }];
  const view = eventsForAdminList(withNext, "2026-12-14", false, false);

  assert.equal(view.openFinished, false);
  assert.deepEqual(
    view.events.map((event) => event.id),
    ["next"]
  );
});
