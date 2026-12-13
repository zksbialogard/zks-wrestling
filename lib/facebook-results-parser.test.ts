import assert from "node:assert/strict";
import { test } from "node:test";

import {
  absorbSeedShadows,
  absorbThinDuplicates,
  dropProseDuplicateEvents,
  isSameCompetitionEvent,
  selectStaleResultIds,
} from "./facebook-event-utils";
import type { FacebookEventResults } from "./facebook-results-types";
import { parsePostsFromHtml } from "./facebook-public-feed";
import {
  competitionScheduleFromMessage,
  extractClubPlace,
  extractEventTitle,
  extractLocation,
  extractYearFromPost,
  newsCreatedAtFromDateKey,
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

test("krótki wpis z archiwum nie dubluje pełnej listy z Facebooka", () => {
  const result = {
    id: "1",
    location: "",
    athlete_name: "Alan Marchocki",
    weight_class: "",
    style: "",
    year: 2026,
    published: true,
    place: 5,
  };
  const events: FacebookEventResults[] = [
    {
      facebook_post_id: "seed-eurocup",
      event_title: "Międzynarodowy Turniej EuroCup w Świeciu",
      event_date: "2026-10-10",
      location: "Świeciu",
      results: [{ ...result, facebook_post_id: "seed-eurocup", event_title: "Międzynarodowy Turniej EuroCup w Świeciu", event_date: "2026-10-10" }],
    },
    {
      facebook_post_id: "1631728505407208",
      event_title: "Międzynarodowy Turniej EuroCup w Świeciu",
      event_date: "2026-10-11",
      location: "Świeciu",
      results: [
        { ...result, id: "2", facebook_post_id: "1631728505407208", event_title: "Międzynarodowy Turniej EuroCup w Świeciu", event_date: "2026-10-11" },
        { ...result, id: "3", athlete_name: "Wiwiana Wyżlic", place: 1, facebook_post_id: "1631728505407208", event_title: "Międzynarodowy Turniej EuroCup w Świeciu", event_date: "2026-10-11" },
      ],
    },
  ];

  const merged = absorbSeedShadows(events);
  assert.equal(merged.length, 1);
  assert.equal(merged[0]?.facebook_post_id, "1631728505407208");
  assert.equal(
    merged[0]?.results.some((item) => item.athlete_name === "Wiwiana Wyżlic"),
    true
  );
});

test("stary zapis tej samej osoby z posta schodzi po nowym odczycie", () => {
  const stale = selectStaleResultIds(
    [
      { id: "old", nameKey: "michal jaworowski", place: 2 },
      { id: "new", nameKey: "michal jaworowski", place: 2 },
      { id: "gone", nameKey: "ktos inny", place: 1 },
    ],
    [{ nameKey: "michal jaworowski", place: 2 }]
  );

  assert.deepEqual(stale, ["new", "gone"]);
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

test("aktualność bierze dzień, w którym zawody się odbyły", () => {
  const range = competitionScheduleFromMessage(
    "W dniach 4-6.12.2026 braliśmy udział w turnieju Heros Lady Open.",
    "2026-12-08T12:00:00.000Z"
  );
  assert.equal(range.start, "2026-12-04");
  assert.equal(range.end, "2026-12-06");
  assert.match(range.label, /4 grudnia 2026/);
  assert.match(range.label, /6 grudnia 2026/);
  assert.equal(newsCreatedAtFromDateKey(range.end), "2026-12-06T12:00:00.000Z");

  const single = competitionScheduleFromMessage(
    "W dniu 10.10.2026 braliśmy udział w turnieju.",
    "2026-10-11T12:00:00.000Z"
  );
  assert.equal(single.start, "2026-10-10");
  assert.equal(single.end, "2026-10-10");

  const fallback = competitionScheduleFromMessage(
    "Turniej bez daty w treści.",
    "2026-11-29T18:00:00.000Z"
  );
  assert.equal(fallback.end, "2026-11-29");
  assert.equal(fallback.explicit, false);

  const titled = competitionScheduleFromMessage(
    "Międzynarodowe Mistrzostwa Polski U20 w Karlinie 28.02-01.03.2026",
    "2026-07-16T12:00:00.000Z"
  );
  assert.equal(titled.start, "2026-02-28");
  assert.equal(titled.end, "2026-03-01");
  assert.equal(titled.explicit, true);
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

test("aktualny wpis dostaje krótką nazwę zawodów i miasto", () => {
  const message = `W dniach 4-6.12.2026 braliśmy udział w jednym z najmocniej obsadzonych turniejów Zapaśniczych w Europie Heros Lady Open w Wałbrzychu. Udział w Turnieju wzięło bowiem aż 25 Państw.

Wracamy z brązowym medalem w kategorii wagowej 73kg , który zdobywa Gil Lena`;

  assert.equal(extractEventTitle(message), "Heros Lady Open");
  assert.equal(extractLocation(message), "Wałbrzychu");
});

test("medal z emotikoną w zdaniu trafia na listę", () => {
  const wiwiana = parseResultsFromMessage(
    "Wyżlic Wiwiana zdobywa 🥉 medal w kategorii wagowej do 58kg"
  );
  assert.equal(wiwiana[0]?.athlete_name, "Wiwiana Wyżlic");
  assert.equal(wiwiana[0]?.place, 3);
  assert.equal(wiwiana[0]?.weight_class, "58");

  const via = parseResultsFromMessage(
    "udało się nam wywalczyć 🥉 medal w kategorii wagowej do 58kg za sprawą Wyżlic Wiwiany"
  );
  assert.equal(via[0]?.athlete_name, "Wiwiana Wyżlic");
  assert.equal(via[0]?.place, 3);

  const klus = parseResultsFromMessage(
    "Klus Mateusz wywalczył 🥉🥉 medal w kategorii wagowej do 80 kg"
  );
  assert.equal(klus[0]?.athlete_name, "Mateusz Klus");
  assert.equal(klus[0]?.place, 3);
  assert.equal(klus[0]?.weight_class, "80");
});

test("medal w długim zdaniu dostaje nazwę mistrzostw", () => {
  assert.equal(
    extractEventTitle(
      "Świetne wieści przybywają do nas z odbywających się właśnie w dalekim Kraśniku Międzynarodowych Mistrzostw Polski, gdzie nasz zawodnik Klus Mateusz wywalczył medal"
    ),
    "Międzynarodowych Mistrzostw Polski"
  );
});

test("krótka lista nie dubluje pełnego turnieju z sąsiedniego dnia", () => {
  const row = {
    id: "1",
    location: "Świeciu",
    weight_class: "",
    style: "",
    year: 2026,
    published: true,
    facebook_post_id: "full",
    event_title: "Międzynarodowy Turniej EuroCup w Świeciu",
  };
  const events: FacebookEventResults[] = [
    {
      facebook_post_id: "full",
      event_title: "Międzynarodowy Turniej EuroCup w Świeciu",
      event_date: "2026-10-11",
      location: "Świeciu",
      results: [1, 2, 3, 4].map((place) => ({
        ...row,
        id: String(place),
        athlete_name: `Zawodnik ${place}`,
        place,
        event_date: "2026-10-11",
      })),
    },
    {
      facebook_post_id: "thin",
      event_title: "Międzynarodowy Turniej EuroCup w Świeciu",
      event_date: "2026-10-10",
      location: "Świeciu",
      results: [
        {
          ...row,
          id: "alan",
          facebook_post_id: "thin",
          athlete_name: "Alan Marchocki",
          place: 5,
          event_date: "2026-10-10",
        },
      ],
    },
  ];

  assert.equal(absorbThinDuplicates(events).length, 1);
});

test("opis weekendu znika, gdy obok jest już krótka nazwa tych samych zawodów", () => {
  const athlete = {
    id: "1",
    location: "",
    athlete_name: "Wiwiana Wyżlic",
    weight_class: "",
    style: "",
    year: 2026,
    published: true,
    place: 2,
    event_date: "2026-11-21",
  };
  const events: FacebookEventResults[] = [
    {
      facebook_post_id: "old",
      event_title:
        "Kolejny sportowy weekend z zapasami za nami . Tym razem braliśmy udział w bardzo mocnym Międzynarodowym Turnieju w Osielsku.",
      event_date: "2026-11-21",
      location: "Osielsku",
      results: [{ ...athlete, facebook_post_id: "old", event_title: "stary opis" }],
    },
    {
      facebook_post_id: "new",
      event_title: "XI Ogólnopolski Turniej Dzieci i Młodzików",
      event_date: "2026-11-21",
      location: "Osielsku",
      results: [{ ...athlete, id: "2", facebook_post_id: "new", event_title: "XI Ogólnopolski Turniej Dzieci i Młodzików" }],
    },
  ];

  const visible = dropProseDuplicateEvents(events);
  assert.deepEqual(
    visible.map((event) => event.event_title),
    ["XI Ogólnopolski Turniej Dzieci i Młodzików"]
  );
});

test("tytuł turnieju bierze krótką linię, nie opis weekendu", () => {
  const message = `Kolejny sportowy weekend z zapasami za nami . Tym razem braliśmy udział w bardzo mocnym Międzynarodowym Turnieju w Osielsku. W
XI Ogólnopolski Turniej Dzieci i Młodzików udział wzięli zawodnicy z Niemiec`;

  assert.equal(extractEventTitle(message), "XI Ogólnopolski Turniej Dzieci i Młodzików");
  assert.equal(extractLocation(message), "Osielsku");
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
