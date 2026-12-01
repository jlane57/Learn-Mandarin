import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { filterVocabulary } from "../js/vocabulary.js";

const dataset = JSON.parse(
  await readFile(new URL("../data/vocab.json", import.meta.url), "utf8"),
);

test("search matches Chinese, pinyin without tones, and English meanings", () => {
  assert.ok(filterVocabulary(dataset.items, { query: "你好" }).some((word) => word.word === "你好"));
  assert.ok(filterVocabulary(dataset.items, { query: "ni hao" }).some((word) => word.word === "你好"));
  assert.ok(filterVocabulary(dataset.items, { query: "hello" }).some((word) => word.word === "你好"));
});

test("standard, level, and progress filters compose correctly", () => {
  const word = { id: "sample", word: "学", pinyin: "xué", meanings: ["to study"], hsk20Level: 1, hsk30Level: 2 };
  const words = [word, { ...word, id: "classic-only", hsk30Level: null }];
  const progress = { cards: { sample: { reps: 1, interval: 2 } } };

  assert.deepEqual(filterVocabulary(words, { standard: "hsk20", level: "1" }), words);
  assert.deepEqual(filterVocabulary(words, { standard: "hsk30", level: "2" }), [word]);
  assert.deepEqual(filterVocabulary(words, { standard: "all", level: "h20:1" }), words);
  assert.deepEqual(filterVocabulary(words, { progressFilter: "learning", progress }), [word]);
});

test("the bundled corpus is complete, unique, and does not invent fallback glosses", () => {
  assert.equal(dataset.count, dataset.items.length);
  assert.equal(new Set(dataset.items.map((word) => word.word)).size, dataset.items.length);
  assert.ok(dataset.items.length > 11_000);
  assert.ok(dataset.items.every((word) => word.id && word.word && Array.isArray(word.meanings)));
  assert.ok(dataset.items.every((word) => (
    !word.meanings.includes("Definition not available in the source dictionaries.")
  )));
  assert.ok(dataset.items.some((word) => word.hsk30Level === "7-9"));
  assert.ok(dataset.items.some((word) => word.hsk20Level === 6));
});
