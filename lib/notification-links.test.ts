import assert from "node:assert/strict";
import { test } from "node:test";

import { clubAlertHref } from "./notification-links";

test("alert zawodnika otwiera klub, nie osobną skrzynkę", () => {
  assert.equal(clubAlertHref("zawodnik"), "/panel-zawodnika/klub");
});

test("alert rodzica i trenera otwiera klub rodzica", () => {
  assert.equal(clubAlertHref("rodzic"), "/panel-rodzica/klub");
  assert.equal(clubAlertHref("trener"), "/panel-rodzica/klub");
  assert.equal(clubAlertHref(), "/panel-rodzica/klub");
});
