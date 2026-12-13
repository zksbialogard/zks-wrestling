import assert from "node:assert/strict";
import { test } from "node:test";

import { isSameCompetitionEvent } from "./facebook-event-utils";
import { parsePostsFromHtml } from "./facebook-public-feed";
import {
  extractClubPlace,
  extractYearFromPost,
  parseResultsFromMessage,
  postPublishedDate,
} from "./facebook-results-parser";

test("lista medali z emotikonami dostaje miejsca", () => {
  const results = parseResultsFromMessage(`
XXX Ogólnopolski Puchar Bałtyku. Turniej w Białogardzie.
🥇Gąsiorowski Marcel
🥈Jaworowski Michał
🥉Nowak Tymon
V miejsca :
Rakowski Robert
`);

  const byName = Object.fromEntries(results.map((item) => [item.athlete_name, item.place]));
  assert.equal(byName["Marcel Gąsiorowski"], 1);
  assert.equal(byName["Michał Jaworowski"], 2);
  assert.equal(byName["Tymon Nowak"], 3);
  assert.equal(byName["Robert Rakowski"], 5);
});

test("zdobywa medal i v-ce mistrzostwo są miejscami", () => {
  const results = parseResultsFromMessage(`
Wracamy z brązowym medalem w kategorii wagowej 73kg , który zdobywa Gil Lena.
V-ce Mistrzem Polski zostaje Napora Hubert i zdobywa medal.
`);

  const lena = results.find((item) => item.athlete_name === "Lena Gil");
  const hubert = results.find((item) => item.athlete_name === "Hubert Napora");
  assert.equal(lena?.place, 3);
  assert.equal(lena?.weight_class, "73");
  assert.equal(hubert?.place, 2);
  assert.equal(results.filter((item) => item.athlete_name === "Hubert Napora").length, 1);
});

test("zawody z różnych dni zostają osobno", () => {
  assert.equal(
    isSameCompetitionEvent("Turniej w Osielsku", "2026-12-01", "Turniej w Wałbrzychu", "2026-12-08"),
    false
  );
  assert.equal(
    isSameCompetitionEvent("Turniej w Osielsku", "2026-12-08", "Turniej w Osielsku", "2026-12-08"),
    true
  );
});

test("data wyniku jest dniem publikacji posta", () => {
  const post = {
    id: "1",
    message: "Turniej wspomniany przy sezonie 2024.",
    created_time: "2026-12-08T12:00:00.000Z",
    permalink_url: "",
  };

  assert.equal(postPublishedDate(post), "2026-12-08");
  assert.equal(extractYearFromPost(post), 2026);
});

test("miejsce drużynowe czyta rzymską liczbę obok emotikony", () => {
  assert.equal(
    extractClubPlace("Na zakończenie zajmujemy 🏆II miejsce Drużynowo."),
    2
  );
  assert.equal(extractClubPlace("Drużynowo zajmujemy I miejsce aequo z organizatorem."), 1);
});

test("tekst wpisu łączy się z numerem posta po zdjęciu", () => {
  const html = `
    {"post_id":"1693","creation_time":1796731036,"attachments":[{"media":{"id":"999888777666"}}]}
    ${"x".repeat(5000)}
    {"message":{"text":"Turniej.\\n🥇Gąsiorowski Marcel"},"attachments":[{"media":{"id":"999888777666"}}]}
  `;

  const [post] = parsePostsFromHtml(html, "https://www.facebook.com/zksbialogard");
  assert.equal(post?.id, "1693");
  assert.match(post?.message || "", /Gąsiorowski Marcel/);
  assert.equal(post?.created_time.startsWith("2026-"), true);
});
