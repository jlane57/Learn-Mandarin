import test from "node:test";
import assert from "node:assert/strict";
import { selectWritingCharacters } from "../js/writing.js";

const words = [
  { id: "1", word: "你好", hsk30Level: 1, hsk20Level: 1 },
  { id: "2", word: "你们", hsk30Level: 1, hsk20Level: 2 },
  { id: "3", word: "谢谢", hsk30Level: 2, hsk20Level: 2 },
];

test("writing sessions choose unique characters from the selected vocabulary level", () => {
  assert.deepEqual(
    selectWritingCharacters(words, { standard: "hsk30", level: "1", count: 10, random: () => 0.99 }),
    ["你", "好", "们"],
  );
  assert.deepEqual(
    selectWritingCharacters(words, { standard: "all", level: "h20:2", count: 10, random: () => 0.99 }),
    ["你", "们", "谢"],
  );
});

test("writing session length is capped by available characters and handles empty lists", () => {
  assert.equal(selectWritingCharacters(words, { count: 2, random: () => 0.99 }).length, 2);
  assert.deepEqual(selectWritingCharacters([], { count: 10 }), []);
  assert.deepEqual(selectWritingCharacters(words, { count: -1 }), []);
});

test("due production cards are prioritized without duplicating characters", () => {
  const progress = {
    cards: {
      "prod:好": { reps: 1, due: "2020-01-01T00:00:00.000Z" },
      "prod:你": { reps: 1, due: "2999-01-01T00:00:00.000Z" },
    },
  };
  assert.deepEqual(
    selectWritingCharacters(words, {
      standard: "hsk30",
      level: "1",
      count: 2,
      progress,
      now: new Date("2025-01-01T00:00:00.000Z"),
      random: () => 0.99,
    }),
    ["好", "们"],
  );
});

test("writing attempts are scheduled by mistakes and help used", async () => {
  const { MAX_FREE_MISTAKES, ratingForWriting } = await import("../js/writing.js");
  assert.equal(MAX_FREE_MISTAKES, 3);
  assert.equal(ratingForWriting(0), "good");
  assert.equal(ratingForWriting(2, false), "good");
  assert.equal(ratingForWriting(0, true), "hard");
  assert.equal(ratingForWriting(3), "again");
  assert.equal(ratingForWriting(5, true), "again");
  assert.equal(ratingForWriting(undefined), "good");
});
