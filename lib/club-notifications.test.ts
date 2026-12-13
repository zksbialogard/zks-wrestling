import assert from "node:assert/strict";
import { test } from "node:test";

import { incomingUnreadIds, receivesClubNotifications } from "./club-notifications";

test("powiadomienie klubowe dostaje każda rola z panelem", () => {
  for (const role of ["rodzic", "zawodnik", "trener", "moderator", "admin"]) {
    assert.equal(receivesClubNotifications(role), true);
  }

  assert.equal(receivesClubNotifications("gosc"), false);
  assert.equal(receivesClubNotifications(), false);
});

test("dźwięk dotyczy tylko powiadomień, których jeszcze nie było", () => {
  assert.deepEqual(incomingUnreadIds(["a", "b"], ["a", "b", "c"]), ["c"]);
  assert.deepEqual(incomingUnreadIds([], ["a"]), ["a"]);
  assert.deepEqual(incomingUnreadIds(["a"], ["a"]), []);
});
