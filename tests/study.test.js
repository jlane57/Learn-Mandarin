import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultProgress } from "../js/storage.js";
import { getStudyQueue, localStudyDay, recordReview } from "../js/study.js";

test("the queue prioritizes due reviews and respects the daily new-word limit", () => {
  const now = new Date(2026, 0, 2, 12);
  const today = localStudyDay(now);
  const progress = createDefaultProgress();
  progress.settings.newPerDay = 2;
  progress.cards["rec:review"] = { reps: 2, interval: 1, due: new Date(now.getTime() - 1000).toISOString() };
  progress.cards["rec:future"] = { reps: 1, interval: 3, due: new Date(now.getTime() + 60_000).toISOString() };
  progress.cards["rec:learnedToday"] = {
    reps: 1,
    interval: 1,
    introducedOn: today,
    due: new Date(now.getTime() + 60_000).toISOString(),
  };
  const words = ["review", "future", "learnedToday", "newOne", "newTwo"]
    .map((id) => ({ id, meanings: ["gloss"] }));

  assert.deepEqual(getStudyQueue(words, progress, now), ["review", "newOne"]);
  assert.deepEqual(getStudyQueue([...words, { id: "no-gloss", meanings: [] }], progress, now), [
    "review",
    "newOne",
  ]);
});

test("production reviews do not consume the daily recognition-card allowance", () => {
  const now = new Date(2026, 0, 2, 12);
  const progress = createDefaultProgress();
  progress.settings.newPerDay = 1;
  progress.cards["prod:你"] = { reps: 1, introducedOn: localStudyDay(now) };
  const words = [
    { id: "first", meanings: ["first gloss"] },
    { id: "second", meanings: ["second gloss"] },
  ];
  assert.deepEqual(getStudyQueue(words, progress, now), ["first"]);
});

test("review ratings schedule cards, track lapses, and update daily streaks", () => {
  const progress = createDefaultProgress();
  const firstDay = new Date(2026, 0, 2, 12);
  progress.stats.lastStudyDay = localStudyDay(new Date(2026, 0, 1, 12));
  progress.stats.streak = 4;

  const first = recordReview(progress, "rec:hsk:爱", "again", firstDay);
  assert.equal(first.reps, 1);
  assert.equal(first.lapses, 1);
  assert.ok(first.interval < 0.01);
  assert.equal(progress.stats.streak, 5);
  assert.equal(progress.stats.reviewsToday, 1);

  recordReview(progress, "rec:hsk:爱", "good", new Date(2026, 0, 2, 13));
  assert.equal(progress.cards["rec:hsk:爱"].interval, 3);
  assert.equal(progress.stats.reviewsToday, 2);

  recordReview(progress, "rec:hsk:爱", "easy", new Date(2026, 0, 3, 12));
  assert.equal(progress.cards["rec:hsk:爱"].interval, 7.5);
  assert.equal(progress.stats.streak, 6);
});

test("invalid ratings are rejected", () => {
  assert.throws(
    () => recordReview(createDefaultProgress(), "rec:hsk:爱", "perfect"),
    { name: "RangeError" },
  );
});

test("hard reviews do not collapse mature intervals", () => {
  const progress = createDefaultProgress();
  progress.cards["rec:mature"] = { reps: 8, interval: 30 };
  recordReview(progress, "rec:mature", "hard", new Date(2026, 0, 2, 12));
  assert.equal(progress.cards["rec:mature"].interval, 36);
});
