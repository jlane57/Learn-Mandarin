import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createQuiz, createTonePairQuiz, createToneQuiz } from "../js/practice.js";

const dataset = JSON.parse(
  await readFile(new URL("../data/vocab.json", import.meta.url), "utf8"),
);

const words = [
  { id: "1", word: "你好", meanings: ["hello"] },
  { id: "2", word: "谢谢", meanings: ["thank you"] },
  { id: "3", word: "再见", meanings: ["goodbye"] },
  { id: "4", word: "朋友", meanings: ["friend"] },
  { id: "5", word: "水", meanings: ["water"] },
  { id: "6", word: "空", meanings: [] },
];

test("quizzes contain unique choices and a valid answer in both directions", () => {
  const chineseToEnglish = createQuiz(words, 4, () => 0);
  assert.equal(chineseToEnglish.length, 4);
  assert.ok(chineseToEnglish.every((question) => (
    question.direction === "chinese-to-english"
      && question.choices.includes(question.answer)
      && new Set(question.choices).size === question.choices.length
  )));

  const englishToChinese = createQuiz(words, 4, () => 0.99);
  assert.ok(englishToChinese.every((question) => (
    question.direction === "english-to-chinese"
      && question.choices.includes(question.answer)
      && new Set(question.choices).size === question.choices.length
  )));
});

test("quiz length is bounded by eligible vocabulary", () => {
  assert.equal(createQuiz(words.slice(0, 2), 10, () => 0).length, 2);
  assert.equal(createQuiz([{ id: "empty", word: "空", meanings: [] }]).length, 0);
});

test("tone drills use tone-marked pinyin from real single-character and two-syllable entries", () => {
  const singleCharacters = dataset.items.filter((item) => /^\p{Script=Han}$/u.test(item.word));
  const singleTone = createToneQuiz(singleCharacters, 10, () => 0.99);
  assert.ok(singleTone.length > 0);
  assert.ok(singleTone.every((question) => (
    question.type === "tone"
      && question.choices.includes(question.answer)
      && question.word
  )));

  const pairs = createTonePairQuiz(dataset.items, 10, () => 0.99);
  assert.ok(pairs.length > 0);
  assert.ok(pairs.every((question) => (
    question.type === "tone-pair"
      && question.choices.includes(question.answer)
      && new Set(question.choices).size === question.choices.length
  )));
});
