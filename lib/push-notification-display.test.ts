import assert from "node:assert/strict";
import { test } from "node:test";

import { buildDisplayedPush } from "./push-notification-display.js";

test("każde powiadomienie jest osobnym alertem z dźwiękiem", () => {
  const first = buildDisplayedPush(
    { title: "Trening", body: "Odwołany", url: "/panel-rodzica/plan", id: "1" },
    10
  );
  const second = buildDisplayedPush(
    { title: "Wyniki", body: "Nowe", url: "/powiadomienia", id: "2" },
    11
  );

  assert.equal(first.options.silent, false);
  assert.equal(Object.hasOwn(first.options, "requireInteraction"), false);
  assert.equal(first.options.renotify, true);
  assert.notEqual(first.options.tag, second.options.tag);
  assert.equal(first.options.data.url, "/panel-rodzica/plan");
  assert.equal(first.options.timestamp, 10);
});

test("pusty komunikat prowadzi do listy powiadomień", () => {
  const item = buildDisplayedPush({}, 5);

  assert.equal(item.title, "ZKS Białogard");
  assert.equal(item.options.body, "Nowe powiadomienie");
  assert.equal(item.options.data.url, "/powiadomienia");
  assert.match(item.options.tag, /^zks-5-/);
});
