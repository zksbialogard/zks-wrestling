import assert from "node:assert/strict";
import { test } from "node:test";

import {
  trainingExceptionNeedsMessage,
  trainingExceptionNotice,
} from "./training-exception-notice";

test("odwołany trening nie wymaga komunikatu", () => {
  assert.equal(trainingExceptionNeedsMessage("cancelled"), false);
  assert.equal(trainingExceptionNeedsMessage("rescheduled"), true);
});

test("powiadomienie o odwołaniu podaje grupę, datę i status", () => {
  const notice = trainingExceptionNotice({
    status: "cancelled",
    groupLabel: "Starsza",
    dateLabel: "poniedziałek, 16 grudnia",
    originalStart: "17:00",
    originalEnd: "19:00",
    message: "Sala w remoncie",
  });

  assert.equal(
    notice,
    "Trening Starsza w dniu poniedziałek, 16 grudnia (17:00–19:00) został odwołany."
  );
  assert.equal(notice.includes("Sala w remoncie"), false);
});
