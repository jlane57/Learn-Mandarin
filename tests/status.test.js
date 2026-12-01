import test from "node:test";
import assert from "node:assert/strict";
import { getCardStatus } from "../js/status.js";

const now = Date.parse("2026-01-02T12:00:00Z");

function progressFor(card) {
  return { cards: { "rec:word": card } };
}

test("unknown and unrepeated cards are unseen", () => {
  assert.equal(getCardStatus("rec:missing", { cards: {} }, now), "unseen");
  assert.equal(getCardStatus("rec:word", progressFor({ reps: 0 }), now), "unseen");
});

test("interval boundaries map to the shared status categories", () => {
  const cases = [
    [0, "learning"],
    [2.99, "learning"],
    [3, "young"],
    [13.99, "young"],
    [14, "mature"],
    [29.99, "mature"],
    [30, "mastered"],
  ];

  for (const [interval, expected] of cases) {
    assert.equal(
      getCardStatus("rec:word", progressFor({ reps: 1, interval }), now),
      expected,
    );
  }
});

test("a recent lapse takes precedence until it is no longer recent", () => {
  const card = {
    reps: 2,
    interval: 7,
    lapses: 1,
    last: "2026-01-02T06:00:00Z",
  };
  assert.equal(getCardStatus("rec:word", progressFor(card), now), "lapsed");
  assert.equal(
    getCardStatus("rec:word", progressFor({ ...card, last: "2025-12-31T12:00:00Z" }), now),
    "young",
  );
});

test("malformed progress does not throw", () => {
  assert.equal(getCardStatus(null, null, now), "unseen");
  assert.equal(getCardStatus("rec:word", { cards: { "rec:word": null } }, now), "unseen");
});
