import assert from "node:assert/strict";
import { test } from "node:test";

import { suggestedSignupWeight } from "./signup-weight";

test("zgłoszenie bierze wagę z ostatniego startu", () => {
  assert.equal(
    suggestedSignupWeight("42", [
      { weight: "44", at: "2026-03-01T00:00:00.000Z" },
      { weight: "46", at: "2026-11-01T00:00:00.000Z" },
      { weight: "  ", at: "2026-12-01T00:00:00.000Z" },
    ]),
    "46"
  );
});

test("bez historii zostaje waga z profilu", () => {
  assert.equal(suggestedSignupWeight("42", []), "42");
});
