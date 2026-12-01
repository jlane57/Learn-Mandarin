import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTatoebaSearchUrl,
  isTatoebaSentenceUrl,
  makeTatoebaCloze,
} from "../js/tatoeba.js";

test("Tatoeba search URL uses the official page with Chinese and direct English filters", () => {
  const url = new URL(buildTatoebaSearchUrl("  你好 "));
  assert.equal(url.origin, "https://tatoeba.org");
  assert.equal(url.pathname, "/en/sentences/search");
  assert.equal(url.searchParams.get("from"), "cmn");
  assert.equal(url.searchParams.get("to"), "eng");
  assert.equal(url.searchParams.get("trans_link"), "direct");
  assert.equal(url.searchParams.get("query"), "你好");
  assert.equal(buildTatoebaSearchUrl("  "), "");
});

test("only official Tatoeba sentence URLs are accepted for attribution", () => {
  assert.equal(isTatoebaSentenceUrl("https://tatoeba.org/en/sentences/12"), true);
  assert.equal(isTatoebaSentenceUrl("https://tatoeba.org/en/sentences/12?x=1"), true);
  assert.equal(isTatoebaSentenceUrl("https://example.com/en/sentences/12"), false);
  assert.equal(isTatoebaSentenceUrl("javascript:alert(1)"), false);
  assert.equal(isTatoebaSentenceUrl("https://tatoeba.org/en/api_v0/search"), false);
});

test("cloze generation masks only an exact word present in a sourced sentence", () => {
  assert.equal(makeTatoebaCloze("你好，你好！", "你好"), "____，你好！");
  assert.equal(makeTatoebaCloze("再见。", "你好"), null);
});
