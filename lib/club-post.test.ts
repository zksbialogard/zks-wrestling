import assert from "node:assert/strict";
import { test } from "node:test";

import { clubPostResultMessage } from "./club-post";

test("publikacja z filmem i powiadomieniem ma jeden komunikat", () => {
  assert.match(clubPostResultMessage({ notify: true, video: true }), /film/);
  assert.match(clubPostResultMessage({ notify: true, video: true }), /powiadomienie/i);
});

test("sam tekst nie wspomina o filmie", () => {
  const message = clubPostResultMessage({ notify: false, video: false });
  assert.equal(message.includes("film"), false);
});
