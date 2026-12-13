import assert from "node:assert/strict";
import { test } from "node:test";

import { buildParentHomeRows } from "./parent-home";
import type { ParentTrainingOverview } from "./parent-training-summary";
import type { TrainingSession } from "./training-groups";

const session: TrainingSession = {
  date: new Date(2026, 11, 14),
  dateKey: "2026-12-14",
  dayName: "Poniedziałek",
  start: "17:30",
  end: "19:30",
  groupId: "starsza",
  groupLabel: "Grupa Starsza",
};

const quietTraining: ParentTrainingOverview = {
  groupsCount: 1,
  nextSession: session,
  nextSessionChildNames: ["Anna Nowak"],
  nextSessionLabel: "jutro",
  nextSessionTime: "17:30–19:30",
  upcomingChange: null,
};

test("start pokazuje odwołanie przed zwykłym treningiem", () => {
  const [training] = buildParentHomeRows({
    training: {
      ...quietTraining,
      upcomingChange: {
        groupId: "starsza",
        groupLabel: "Grupa Starsza",
        childNames: ["Anna Nowak"],
        session,
        exception: {
          id: "ex-1",
          group_id: "starsza",
          session_date: "2026-12-14",
          status: "cancelled",
          original_start: "17:30",
          original_end: "19:30",
          new_start: null,
          new_end: null,
          message: "",
          created_at: "2026-12-01T00:00:00.000Z",
        },
      },
    },
    unpaidFeeCount: 0,
    nextEvent: null,
  });

  assert.equal(training.kicker, "Odwołany trening");
  assert.equal(training.attention, true);
  assert.equal(training.href, "/panel-rodzica/plan");
});

test("składki do zapłaty dostają osobny przycisk", () => {
  const rows = buildParentHomeRows({
    training: quietTraining,
    unpaidFeeCount: 2,
    nextEvent: null,
  });

  assert.equal(rows[1]?.title, "2 składki do zapłaty");
  assert.equal(rows[1]?.cta, "Opłać");
  assert.equal(rows[1]?.attention, true);
});

test("zawody bez zgłoszenia prowadzą do zapisu", () => {
  const rows = buildParentHomeRows({
    training: null,
    unpaidFeeCount: 0,
    nextEvent: {
      id: "event-1",
      title: "Turniej w Koszalinie",
      dateLabel: "20 grudnia 2026",
      registeredNames: [],
    },
  });

  assert.equal(rows[2]?.cta, "Zgłoś");
  assert.equal(rows[2]?.href, "/zawody/event-1");
  assert.equal(rows[2]?.attention, true);
  assert.match(rows[2]?.description ?? "", /20 grudnia 2026/);
});

test("zgłoszone dziecko widać na starcie", () => {
  const rows = buildParentHomeRows({
    training: quietTraining,
    unpaidFeeCount: 0,
    nextEvent: {
      id: "event-2",
      title: "Mistrzostwa",
      dateLabel: "4 stycznia 2027",
      registeredNames: ["Jan Kowalski"],
    },
  });

  assert.equal(rows[2]?.cta, "Szczegóły");
  assert.match(rows[2]?.description ?? "", /Jan Kowalski/);
  assert.equal(rows[2]?.attention, false);
  assert.equal(rows[0]?.kicker, "Najbliższy trening");
  assert.equal(rows[1]?.title, "Wszystko opłacone");
});
