import assert from "node:assert/strict";
import { test } from "node:test";

import { buildAdminHomeRows } from "./admin-home";

test("oczekujące zgłoszenia są pierwsze i wymagają reakcji", () => {
  const [registrations] = buildAdminHomeRows({
    pendingRegistrationCount: 2,
    athleteCount: 40,
    parentCount: 30,
  });

  assert.equal(registrations?.title, "2 zgłoszenia czekają");
  assert.equal(registrations?.attention, true);
  assert.equal(registrations?.href, "/admin/zgloszenia");
});

test("pusty pulpit nie udaje zaległych składek", () => {
  const rows = buildAdminHomeRows({
    pendingRegistrationCount: 0,
    athleteCount: 0,
    parentCount: 0,
  });

  assert.equal(rows[0]?.attention, false);
  assert.equal(rows[1]?.href, "/admin/skladki");
  assert.equal(rows[1]?.title.includes("150"), false);
  assert.equal(rows[2]?.title, "0 zawodników, 0 rodziców");
});
