import test from "node:test";
import assert from "node:assert/strict";
import { segmentChineseText } from "../js/reader.js";

test("reader segmentation preserves the supplied text and separates punctuation", () => {
  const source = "你好。";
  const segments = segmentChineseText(source);
  assert.equal(segments.map((part) => part.text).join(""), source);
  assert.ok(segments.some((part) => part.text === "你好" && part.isWordLike));
  assert.ok(segments.some((part) => part.text === "。" && !part.isWordLike));
});
