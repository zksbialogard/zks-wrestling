import assert from "node:assert/strict";
import { test } from "node:test";

import { shouldOfferAppRefresh } from "./pwa-update";

test("pasek odświeżenia pojawia się, gdy serwer ma nowszy commit", () => {
  assert.equal(
    shouldOfferAppRefresh("aaa1111", "bbb2222"),
    true
  );
});

test("ta sama wersja nie prosi o odświeżenie", () => {
  assert.equal(shouldOfferAppRefresh("aaa1111", "aaa1111"), false);
  assert.equal(shouldOfferAppRefresh("dev", "bbb2222"), false);
  assert.equal(shouldOfferAppRefresh("aaa1111", "dev"), false);
  assert.equal(shouldOfferAppRefresh("", "bbb2222"), false);
});
