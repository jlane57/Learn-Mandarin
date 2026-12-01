import test from "node:test";
import assert from "node:assert/strict";
import { createDefaultProgress } from "../js/storage.js";
import { getStudyQueue, localStudyDay, recordReview } from "../js/study.js";

test("the queue prioritizes due reviews and respects the daily new-word limit", () => {
  const now = new Date(2026, 0, 2, 12);
  const today = localStudyDay(now);
  const progress = createDefaultProgress();
  progress.settings.newPerDay = 2;
  progress.cards.review = { reps: 2, interval: 1, due: new Date(now.getTime() - 1000).toISOString() };
  progress.cards.future = { reps: 1, interval: 3, due: new Date(now.getTime() + 60_000).toISOString() };
  progress.cards.learnedToday = {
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

test("review ratings schedule cards, track lapses, and update daily streaks", () => {
  const progress = createDefaultProgress();
  const firstDay = new Date(2026, 0, 2, 12);
  progress.stats.lastStudyDay = localStudyDay(new Date(2026, 0, 1, 12));
  progress.stats.streak = 4;

  const first = recordReview(progress, "hsk:爱", "again", firstDay);
  assert.equal(first.reps, 1);
  assert.equal(first.lapses, 1);
  assert.ok(first.interval < 0.01);
  assert.equal(progress.stats.streak, 5);
  assert.equal(progress.stats.reviewsToday, 1);

  recordReview(progress, "hsk:爱", "good", new Date(2026, 0, 2, 13));
  assert.equal(progress.cards["hsk:爱"].interval, 3);
  assert.equal(progress.stats.reviewsToday, 2);

  recordReview(progress, "hsk:爱", "easy", new Date(2026, 0, 3, 12));
  assert.equal(progress.cards["hsk:爱"].interval, 7.5);
  assert.equal(progress.stats.streak, 6);
});

test("invalid ratings are rejected", () => {
  assert.throws(
    () => recordReview(createDefaultProgress(), "hsk:爱", "perfect"),
    { name: "RangeError" },
  );
});

test("hard reviews do not collapse mature intervals", () => {
  const progress = createDefaultProgress();
  progress.cards.mature = { reps: 8, interval: 30 };
  recordReview(progress, "mature", "hard", new Date(2026, 0, 2, 12));
  assert.equal(progress.cards.mature.interval, 36);
});
