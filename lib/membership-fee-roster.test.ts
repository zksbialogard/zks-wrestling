import assert from "node:assert/strict";
import { test } from "node:test";

import { planMembershipParticipantUpserts } from "./membership-participant-identity";
import type { MembershipParticipantRecord } from "./membership-fee-types";
import { isChargeableMembershipParticipant } from "./membership-fee-roster";
import { canAccessParentPayments } from "./parent-payment-access";

const inactiveAppChild: MembershipParticipantRecord = {
  id: "p1",
  child_name: "Anna",
  child_surname: "Kowalska",
  child_id: "child-1",
  parent_uid: "parent-1",
  active: false,
  source: "app",
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
};

test("opłaty widzi tylko rodzic", () => {
  assert.equal(canAccessParentPayments("rodzic"), true);
  assert.equal(canAccessParentPayments("zawodnik"), false);
  assert.equal(canAccessParentPayments("admin"), false);
  assert.equal(canAccessParentPayments("gosc"), false);
});

test("lista składek bierze aplikację i dopisane osoby, pomija skreślone", () => {
  assert.equal(
    isChargeableMembershipParticipant({ active: true, parent_uid: "parent", source: "app" }),
    true
  );
  assert.equal(
    isChargeableMembershipParticipant({ active: true, parent_uid: null, source: "manual" }),
    true
  );
  assert.equal(
    isChargeableMembershipParticipant({ active: false, parent_uid: "parent", source: "app" }),
    false
  );
});

test("pobranie z aplikacji nie przywraca osoby skreślonej z listy", () => {
  const plan = planMembershipParticipantUpserts(
    [inactiveAppChild],
    [
      {
        child_name: "Anna",
        child_surname: "Kowalska",
        child_id: "child-1",
        parent_uid: "parent-1",
        active: true,
        source: "app",
      },
    ],
    { preserveInactive: true }
  );

  assert.equal(plan[0]?.row.active, false);
});
