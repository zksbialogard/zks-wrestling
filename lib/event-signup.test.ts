import assert from "node:assert/strict";
import { test } from "node:test";

import { eventBackHref, registrationBulkMessage } from "./event-signup";

test("rodzic wraca do planu, gość do terminarza", () => {
  assert.equal(eventBackHref("rodzic"), "/panel-rodzica/plan");
  assert.equal(eventBackHref("zawodnik"), "/panel-zawodnika/plan");
  assert.equal(eventBackHref(), "/kalendarz-imprez");
});

test("zbiorcze zgłoszenie mówi, ile dzieci zapisano", () => {
  assert.equal(registrationBulkMessage(0), "Wybrane dzieci są już zgłoszone.");
  assert.equal(registrationBulkMessage(1), "Zgłoszono 1 dziecko na zawody.");
  assert.equal(registrationBulkMessage(3), "Zgłoszono 3 dzieci na zawody.");
});
