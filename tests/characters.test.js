import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  countKnownCharacters,
  filterCharacters,
  getCharacterStatus,
} from "../js/characters.js";

const characters = JSON.parse(
  await readFile(new URL("../data/characters.json", import.meta.url), "utf8"),
).items;

test("frequency dataset contains the source-ranked top 3,000 unique characters", () => {
  assert.equal(characters.length, 3000);
  assert.deepEqual(characters.slice(0, 3).map(({ rank }) => rank), [1, 2, 3]);
  assert.deepEqual(characters.slice(-3).map(({ rank }) => rank), [2998, 2999, 3000]);
  assert.equal(new Set(characters.map(({ hanzi }) => hanzi)).size, 3000);
});

test("character status uses the shared status function with production card IDs", () => {
  const progress = {
    cards: {
      "prod:的": { reps: 1, interval: 3 },
      "prod:一": { reps: 1, interval: 30 },
    },
  };
  assert.equal(getCharacterStatus({ hanzi: "的" }, progress), "young");
  assert.equal(getCharacterStatus({ hanzi: "一" }, progress), "mastered");
});

test("character filtering keeps frequency order, status groups, and rank jumps", () => {
  const items = [
    { rank: 3, hanzi: "丙" },
    { rank: 1, hanzi: "甲" },
    { rank: 2, hanzi: "乙" },
  ];
  const progress = {
    cards: {
      "prod:乙": { reps: 1, interval: 1 },
      "prod:丙": { reps: 1, interval: 30 },
    },
  };
  assert.deepEqual(
    filterCharacters(items, { status: "learning", progress }).map(({ hanzi }) => hanzi),
    ["乙"],
  );
  assert.deepEqual(
    filterCharacters(items, { status: "mastered", progress }).map(({ hanzi }) => hanzi),
    ["丙"],
  );
  assert.deepEqual(
    filterCharacters(items, { startRank: 2, limit: 1 }).map(({ hanzi }) => hanzi),
    ["乙"],
  );
  assert.equal(countKnownCharacters(items, progress), 1);
});
