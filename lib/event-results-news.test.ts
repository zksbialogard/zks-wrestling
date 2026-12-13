import assert from "node:assert/strict";
import { test } from "node:test";

import { buildEventResultsNews } from "./event-results-news";

test("aktualność z wyników układa miejsca od najlepszego", () => {
  const news = buildEventResultsNews({
    title: "Puchar Miasta",
    eventDate: "2026-04-04",
    location: "Białogard",
    athletes: [
      { athlete_name: "Anna Nowak", weight_class: "46", place: 3 },
      { athlete_name: "Jan Kowalski", weight_class: "52", place: 1 },
      { athlete_name: "Bez miejsca", weight_class: "60", place: null },
    ],
  });

  assert.equal(news.title, "Wyniki: Puchar Miasta");
  assert.match(news.content, /Jan Kowalski \(52 kg\): 🥇 1\. miejsce/);
  assert.ok(news.content.indexOf("Jan Kowalski") < news.content.indexOf("Anna Nowak"));
  assert.equal(news.content.includes("Bez miejsca"), false);
});
