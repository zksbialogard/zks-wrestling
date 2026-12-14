import assert from "node:assert/strict";
import { test } from "node:test";

import { searchResultEvents } from "./results-search";

const events = [
  {
    event_title: "Puchar",
    results: [{ athlete_name: "Anna Nowak" }, { athlete_name: "Jan Kowalski" }],
  },
  {
    event_title: "Memoriał",
    results: [{ athlete_name: "Oliwia Wiśniewska" }],
  },
];

test("szukanie zawodnika zostawia tylko jego starty", () => {
  const found = searchResultEvents(events, "nowak");
  assert.equal(found.length, 1);
  assert.deepEqual(found[0].matches, ["Anna Nowak"]);
});

test("krótkie hasło nie chowa listy", () => {
  assert.equal(searchResultEvents(events, "a").length, 2);
  assert.equal(searchResultEvents(events, "wisniew").length, 1);
});
