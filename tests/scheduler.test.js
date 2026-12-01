import test from "node:test";
import assert from "node:assert/strict";
import { review } from "../js/scheduler.js";

test("review returns an independently scheduled card with local introduction date", () => {
  const now = new Date(2026, 0, 2, 12);
  const card = review({ note: "keep this" }, "good", now);
  assert.equal(card.note, "keep this");
  assert.equal(card.reps, 1);
  assert.equal(card.interval, 3);
  assert.equal(card.introducedOn, "2026-01-02");
  assert.equal(card.due, new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString());
});

test("again records a lapse and invalid ratings or dates are rejected", () => {
  const card = review({ reps: 2, lapses: 1 }, "again", new Date("2026-01-02T12:00:00Z"));
  assert.equal(card.lapses, 2);
  assert.throws(() => review({}, "perfect"), { name: "RangeError" });
  assert.throws(() => review({}, "good", new Date("invalid")), { name: "TypeError" });
});
