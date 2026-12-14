import assert from "node:assert/strict";
import { test } from "node:test";

import {
  canAccessAdminPath,
  getPanelHref,
  getPanelHrefForProfile,
  hasParentPanelAccess,
  isPanelPathAllowedForRole,
} from "./panel-routes";

test("rodzic zostaje w panelu rodzica", () => {
  assert.equal(hasParentPanelAccess("rodzic"), true);
  assert.equal(getPanelHref("rodzic"), "/panel-rodzica");
  assert.equal(isPanelPathAllowedForRole("/admin/plan", "rodzic"), false);
});

test("moderator i trener wchodzą do planu, nie do składek ani panelu rodzica", () => {
  for (const role of ["moderator", "trener"] as const) {
    assert.equal(hasParentPanelAccess(role), false);
    assert.equal(getPanelHref(role), "/admin/plan");
    assert.equal(canAccessAdminPath("/admin/plan", role), true);
    assert.equal(canAccessAdminPath("/admin/zawody/abc", role), true);
    assert.equal(canAccessAdminPath("/admin/wiadomosc", role), true);
    assert.equal(canAccessAdminPath("/admin/skladki", role), false);
    assert.equal(canAccessAdminPath("/admin", role), false);
    assert.equal(isPanelPathAllowedForRole("/panel-rodzica", role), false);
  }
});

test("powiadomienia są dostępne dla każdej roli z panelem", () => {
  for (const role of ["rodzic", "zawodnik", "trener", "moderator", "admin"] as const) {
    assert.equal(isPanelPathAllowedForRole("/powiadomienia", role), true);
  }

  assert.equal(isPanelPathAllowedForRole("/powiadomienia", "gosc"), false);
});

test("konto bez akceptacji klubu nie wchodzi do panelu", () => {
  assert.equal(
    getPanelHrefForProfile({ rola: "rodzic", akceptacja: "oczekuje" }),
    "/konto/oczekuje"
  );
  assert.equal(getPanelHrefForProfile({ rola: "rodzic" }), "/panel-rodzica");
});

test("admin widzi cały panel", () => {
  assert.equal(getPanelHref("admin"), "/admin");
  assert.equal(canAccessAdminPath("/admin/skladki", "admin"), true);
  assert.equal(canAccessAdminPath("/admin", "admin"), true);
});
