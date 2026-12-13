import assert from "node:assert/strict";
import { test } from "node:test";

import { clubYearsSinceFounding } from "./club-age";

test("lata klubu liczą się od 2020", () => {
  assert.equal(clubYearsSinceFounding(2020), 0);
  assert.equal(clubYearsSinceFounding(2026), 6);
  assert.equal(clubYearsSinceFounding(2027), 7);
});
