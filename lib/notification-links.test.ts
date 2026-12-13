import assert from "node:assert/strict";
import { test } from "node:test";

import { clubAlertHref } from "./notification-links";

test("alert zawodnika otwiera klub, nie osobną skrzynkę", () => {
  assert.equal(clubAlertHref("zawodnik"), "/panel-zawodnika/klub");
});

test("alert rodzica otwiera klub, a kadra wspólną listę", () => {
  assert.equal(clubAlertHref("rodzic"), "/panel-rodzica/klub");
  assert.equal(clubAlertHref("trener"), "/powiadomienia");
  assert.equal(clubAlertHref("admin"), "/powiadomienia");
  assert.equal(clubAlertHref("moderator"), "/powiadomienia");
  assert.equal(clubAlertHref(), "/powiadomienia");
});
