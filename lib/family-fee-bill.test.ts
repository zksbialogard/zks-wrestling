import assert from "node:assert/strict";
import { test } from "node:test";

import { buildFamilyFeeBill, familySurname, groupPendingFamilyReports } from "./family-fee-bill";

const march = {
  id: "a",
  child_name: "Anna",
  child_surname: "Kowalska",
  period_month: "2026-03",
  amount_grosze: 15000,
  status: "due" as const,
  parent_uid: "parent-1",
  parent_reported_method: null,
};

const april = {
  ...march,
  id: "b",
  child_name: "Jan",
  child_surname: "Kowalski",
  period_month: "2026-04",
};

test("rachunek rodziny bierze najstarszy miesiąc i sumę dzieci", () => {
  const bill = buildFamilyFeeBill([
    april,
    march,
    { ...march, id: "c", child_name: "Ewa" },
  ]);

  assert.equal(bill?.periodMonth, "2026-03");
  assert.equal(bill?.totalGrosze, 30000);
  assert.equal(bill?.surname, "Kowalska");
  assert.equal(bill?.waiting, false);
  assert.deepEqual(bill?.payableIds, ["a", "c"]);
});

test("zgłoszona wpłata czeka na klub i nie jest drugi raz do zapłaty", () => {
  const bill = buildFamilyFeeBill([
    { ...march, parent_reported_method: "transfer" },
    april,
  ]);

  assert.equal(bill?.waiting, true);
  assert.equal(bill?.payableIds.length, 0);
});

test("rodzeństwo z jednego przelewu jest jednym wierszem", () => {
  const [group] = groupPendingFamilyReports([
    { ...march, parent_reported_method: "blik" },
    { ...march, id: "c", child_name: "Ewa", parent_reported_method: "blik" },
  ]);

  assert.equal(group?.feeIds.length, 2);
  assert.equal(group?.amountGrosze, 30000);
  assert.equal(familySurname(["Kowalska", "Kowalska"]), "Kowalska");
});
