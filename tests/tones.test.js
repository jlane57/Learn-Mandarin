import test from "node:test";
import assert from "node:assert/strict";
import { getPinyinTones, toneForPinyinSyllable } from "../js/tones.js";

test("tone marks are read from the bundled pinyin spelling", () => {
  assert.deepEqual(getPinyinTones("mā má mǎ mà"), [1, 2, 3, 4]);
  assert.deepEqual(getPinyinTones("nǐ hǎo"), [3, 3]);
  assert.equal(toneForPinyinSyllable("de"), 5);
});
