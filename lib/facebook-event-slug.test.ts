import assert from "node:assert/strict";
import { test } from "node:test";

import {
  facebookEventPath,
  facebookEventSlug,
  findFacebookEventBySlug,
  groupResultsByPlace,
  resultCountLabel,
} from "./facebook-event-slug";
import type { FacebookEventResults } from "./facebook-results-types";

test("adres wyników jest stały i da się po nim znaleźć zawody", () => {
  const event = {
    facebook_post_id: "1",
    event_title: "Heros Lady Open",
    event_date: "2026-12-08",
    location: "Wałbrzychu",
    results: [],
  } as FacebookEventResults;

  const slug = facebookEventSlug(event.event_title, event.event_date);
  assert.equal(slug.includes("/"), false);
  assert.equal(slug.includes(" "), false);
  assert.equal(facebookEventSlug(event.event_title, "2026-12-08T12:00:00.000Z"), slug);
  assert.equal(findFacebookEventBySlug([event], slug)?.event_title, "Heros Lady Open");
  assert.equal(facebookEventPath(event.event_title, event.event_date), `/zawody/wyniki-zawodow/${slug}`);
});

test("liczba miejsc odmienia się po polsku", () => {
  assert.equal(resultCountLabel(1), "1 miejsce");
  assert.equal(resultCountLabel(2), "2 miejsca");
  assert.equal(resultCountLabel(5), "5 miejsc");
  assert.equal(resultCountLabel(12), "12 miejsc");
  assert.equal(resultCountLabel(22), "22 miejsca");
});

test("miejsca na stronie szczegółów idą od najlepszego", () => {
  const groups = groupResultsByPlace([
    { athlete_name: "Borys Bolimowski", place: 1 },
    { athlete_name: "Alan Grygonis", place: 1 },
    { athlete_name: "Michał Jaworowski", place: 2 },
  ]);

  assert.deepEqual(
    groups.map((group) => group.place),
    [1, 2]
  );
  assert.deepEqual(
    groups[0]?.results.map((result) => result.athlete_name),
    ["Alan Grygonis", "Borys Bolimowski"]
  );
});
