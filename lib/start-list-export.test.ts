import assert from "node:assert/strict";
import { test } from "node:test";

import { buildStartListMessage } from "./start-list-export";

test("wiadomość z listy ma imię i wagę", () => {
  const message = buildStartListMessage("Puchar", [
    {
      child_name: "Anna",
      child_surname: "Nowak",
      child_weight: "46",
      status: "approved",
    },
    {
      child_name: "Jan",
      child_surname: "Lis",
      child_weight: "52",
      status: "rejected",
    },
  ]);

  assert.match(message, /Lista startowa: Puchar/);
  assert.match(message, /Anna Nowak — 46 kg/);
  assert.equal(message.includes("Jan Lis"), false);
});
