import assert from "node:assert/strict";
import { test } from "node:test";

import { formatAthletePlaces } from "./event-card";

test("wynik pokazuje miejsce dziecka", () => {
  assert.equal(
    formatAthletePlaces([
      { athleteName: "Anna Nowak", place: 2 },
      { athleteName: "Jan Kowalski", place: null },
    ]),
    "Anna Nowak — 2. miejsce"
  );
});

test("brak miejsc nie tworzy linijki", () => {
  assert.equal(formatAthletePlaces([{ athleteName: "Anna Nowak", place: null }]), null);
});
