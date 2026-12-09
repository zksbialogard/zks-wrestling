import assert from "node:assert/strict";

import type { MembershipParticipantInsert, MembershipParticipantRecord } from "./membership-fee-types";
import {
  disambiguatedParticipantSurname,
  isParticipantNameConflict,
  membershipParticipantWriteError,
  participantUniqueNameKey,
  planMembershipParticipantUpserts,
} from "./membership-participant-identity";

function child(
  id: string,
  name: string,
  surname: string,
  parentUid: string | null = "parent"
): MembershipParticipantInsert {
  return {
    child_name: name,
    child_surname: surname,
    child_id: id,
    parent_uid: parentUid,
    active: true,
    source: "app",
  };
}

function record(
  id: string,
  row: MembershipParticipantInsert,
  participantId = `db-${id}`
): MembershipParticipantRecord {
  return {
    id: participantId,
    child_name: row.child_name,
    child_surname: row.child_surname,
    child_id: row.child_id ?? null,
    parent_uid: row.parent_uid ?? null,
    active: row.active ?? true,
    source: row.source ?? "app",
    notes: row.notes ?? null,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  };
}

function keysOf(existing: MembershipParticipantRecord[], plan = planMembershipParticipantUpserts(existing, [])) {
  const byId = new Map(
    existing.map((item) => [item.id, participantUniqueNameKey(item.child_name, item.child_surname)])
  );

  const inserted: string[] = [];

  for (const item of plan) {
    const key = participantUniqueNameKey(item.row.child_name, item.row.child_surname);
    if (item.action === "insert") {
      inserted.push(key);
      continue;
    }

    if (item.id) {
      byId.set(item.id, key);
    }
  }

  return [...byId.values(), ...inserted];
}

function assertUnique(keys: string[]) {
  assert.equal(new Set(keys).size, keys.length);
}

const duplicateTwins = [
  child("child-b", "Anna", "Nowak"),
  child("child-a", "Anna", " Nowak "),
];

const firstPlan = planMembershipParticipantUpserts([], duplicateTwins);
assert.equal(firstPlan.length, 2);
assert.equal(firstPlan.filter((item) => item.action === "insert").length, 2);
assert.equal(firstPlan.find((item) => item.row.child_id === "child-a")?.row.child_surname, "Nowak");
assert.equal(
  firstPlan.find((item) => item.row.child_id === "child-b")?.row.child_surname,
  disambiguatedParticipantSurname("Nowak", "child-b")
);
assertUnique(keysOf([], firstPlan));

const saved = firstPlan.map((item) => record(item.row.child_id || "x", item.row));
const secondPlan = planMembershipParticipantUpserts(saved, duplicateTwins);
assert.equal(secondPlan.filter((item) => item.action === "insert").length, 0);
assert.deepEqual(
  secondPlan.map((item) => [item.row.child_id, item.row.child_surname]).sort(),
  firstPlan.map((item) => [item.row.child_id, item.row.child_surname]).sort()
);

const repeatedChild = planMembershipParticipantUpserts(
  [],
  [child("same", "Jan", "Kowalski", "p1"), child("same", "Jan", "Kowalski", "p2")]
);
assert.equal(repeatedChild.length, 1);
assert.equal(repeatedChild[0]?.row.parent_uid, "p2");
assertUnique(keysOf([], repeatedChild));

const roster = Array.from({ length: 62 }, (_, index) =>
  child(`id-${String(index).padStart(2, "0")}`, "Zawodnik", index % 7 === 0 ? "Kowalski" : `Nazwisko${index}`)
);
const rosterPlan = planMembershipParticipantUpserts([], roster);
assert.equal(rosterPlan.length, 62);
assert.equal(rosterPlan.filter((item) => item.action === "insert").length, 62);
assertUnique(keysOf([], rosterPlan));
assert.ok(rosterPlan.filter((item) => item.row.child_surname.includes(" · ")).length >= 1);

const existingManual: MembershipParticipantRecord = {
  id: "manual-1",
  child_name: "Anna",
  child_surname: "Nowak",
  child_id: null,
  parent_uid: null,
  active: true,
  source: "manual",
  notes: "z importu",
  created_at: "2026-09-01T00:00:00.000Z",
  updated_at: "2026-09-01T00:00:00.000Z",
};
const adopted = planMembershipParticipantUpserts(
  [existingManual],
  [child("child-a", "Anna", "Nowak"), child("child-b", "Anna", "Nowak")]
);
assert.equal(adopted.filter((item) => item.action === "insert").length, 1);
assert.equal(adopted.find((item) => item.id === "manual-1")?.action, "update");
assert.equal(adopted.find((item) => item.id === "manual-1")?.row.child_id, "child-a");
assert.equal(adopted.find((item) => item.id === "manual-1")?.row.notes, "z importu");
assertUnique(keysOf([existingManual], adopted));

const distinctDiacritics = planMembershipParticipantUpserts(
  [],
  [child("l-1", "Jan", "Lukasz"), child("l-2", "Jan", "Łukasz")]
);
assert.deepEqual(
  distinctDiacritics.map((item) => item.row.child_surname).sort(),
  ["Lukasz", "Łukasz"]
);

assert.equal(participantUniqueNameKey(" Anna ", "Nowak"), participantUniqueNameKey("Anna", "Nowak"));
assert.equal(
  isParticipantNameConflict(new Error('duplicate key value violates unique constraint "membership_participants_name_uidx"')),
  true
);
assert.equal(
  membershipParticipantWriteError(
    new Error('duplicate key value violates unique constraint "membership_participants_name_uidx"')
  ).message.includes("membership_participants_name_uidx"),
  false
);

console.log("membership participant identity: ok");
