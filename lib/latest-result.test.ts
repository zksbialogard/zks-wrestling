import assert from "node:assert/strict";
import { test } from "node:test";

import { latestResultForNames } from "./latest-result";

test("start pokazuje najnowsze miejsce dziecka", () => {
  const result = latestResultForNames(
    [
      {
        event_title: "Stary turniej",
        event_date: "2026-10-01",
        results: [{ athlete_name: "Lena Gil", place: 1, published: true }],
      },
      {
        event_title: "Heros Lady Open",
        event_date: "2026-12-06",
        results: [
          { athlete_name: "Gil Lena", place: 3, published: true },
          { athlete_name: "Inna Osoba", place: 1, published: true },
        ],
      },
    ],
    ["Lena Gil"]
  );

  assert.equal(result?.eventTitle, "Heros Lady Open");
  assert.match(result?.placeLabel || "", /3\. miejsce/);
  assert.match(result?.href || "", /wyniki-zawodow/);
});

test("brak nazwiska nie tworzy linii", () => {
  assert.equal(latestResultForNames([], []), null);
});
