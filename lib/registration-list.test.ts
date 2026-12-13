import assert from "node:assert/strict";
import { test } from "node:test";

import { isOnStartList, registrationStatusLabel } from "./registration-types";

test("zapis i starsze oczekujące są na liście, skreślone nie", () => {
  assert.equal(isOnStartList("approved"), true);
  assert.equal(isOnStartList("pending"), true);
  assert.equal(isOnStartList("rejected"), false);
  assert.equal(registrationStatusLabel("approved"), "Na liście");
  assert.equal(registrationStatusLabel("pending"), "Na liście");
  assert.equal(registrationStatusLabel("rejected"), "Skreślone");
});
