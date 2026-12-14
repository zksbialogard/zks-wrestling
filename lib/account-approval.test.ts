import assert from "node:assert/strict";
import { test } from "node:test";

import {
  accountNeedsReview,
  isAccountApproved,
  pendingAccountsTitle,
} from "./account-approval";

test("stare konta bez pola zostają zaakceptowane", () => {
  assert.equal(isAccountApproved(undefined), true);
  assert.equal(isAccountApproved("zaakceptowane"), true);
  assert.equal(isAccountApproved("oczekuje"), false);
  assert.equal(isAccountApproved("odrzucone"), false);
  assert.equal(accountNeedsReview("oczekuje"), true);
});

test("liczba kont do akceptacji ma polską odmianę", () => {
  assert.equal(pendingAccountsTitle(1), "1 nowe konto czeka na akceptację");
  assert.equal(pendingAccountsTitle(2), "2 nowe konta czekają na akceptację");
  assert.equal(pendingAccountsTitle(5), "5 nowych kont czeka na akceptację");
});
