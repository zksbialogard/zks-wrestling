import assert from "node:assert/strict";
import { test } from "node:test";

import { buildAdminHomeRows, reportedFeePreviewLine } from "./admin-home";

test("pulpit prowadzi do listy najbliższych zawodów", () => {
  const [event] = buildAdminHomeRows({
    nextEvent: {
      id: "start-1",
      title: "Puchar Miasta",
      dateLabel: "4 kwietnia 2026",
      onListCount: 3,
    },
    reportedFeeCount: 0,
    athleteCount: 40,
    parentCount: 30,
  });

  assert.equal(event?.title, "Puchar Miasta");
  assert.equal(event?.description, "4 kwietnia 2026 · 3 dzieci na liście");
  assert.equal(event?.href, "/admin/zawody/start-1");
  assert.equal(event?.cta, "Lista");
});

test("zgłoszone wpłaty wymagają potwierdzenia", () => {
  const rows = buildAdminHomeRows({
    nextEvent: null,
    reportedFeeCount: 2,
    athleteCount: 0,
    parentCount: 0,
  });

  assert.equal(rows[0]?.title, "Brak najbliższych zawodów");
  assert.equal(rows[1]?.title, "2 wpłaty czekają na potwierdzenie");
  assert.equal(rows[1]?.attention, true);
  assert.equal(rows[1]?.href, "/admin/skladki");
  assert.equal(rows[1]?.title.includes("150"), false);
});

test("zgłoszona wpłata na pulpicie ma imię, kwotę i sposób", () => {
  assert.equal(
    reportedFeePreviewLine({
      id: "fee-1",
      name: "Anna Nowak",
      amountLabel: "150 zł",
      methodLabel: "BLIK",
    }),
    "Anna Nowak · 150 zł · BLIK"
  );
});
