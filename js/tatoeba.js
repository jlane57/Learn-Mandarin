const TATOEBA_SEARCH_URL = "https://tatoeba.org/en/sentences/search";

export function buildTatoebaSearchUrl(query) {
  const word = String(query ?? "").trim();
  if (!word) return "";
  const url = new URL(TATOEBA_SEARCH_URL);
  url.search = new URLSearchParams({
    from: "cmn",
    to: "eng",
    trans_to: "eng",
    trans_filter: "limit",
    trans_link: "direct",
    query: word,
  });
  return url.href;
}

export function isTatoebaSentenceUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://tatoeba.org"
      && /^\/en\/sentences\/\d+\/?$/u.test(url.pathname);
  } catch {
    return false;
  }
}

export function makeTatoebaCloze(sentence, word) {
  if (typeof sentence !== "string" || typeof word !== "string" || !word) return null;
  const index = sentence.indexOf(word);
  if (index < 0) return null;
  return `${sentence.slice(0, index)}____${sentence.slice(index + word.length)}`;
}
