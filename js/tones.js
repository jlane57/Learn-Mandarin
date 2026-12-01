const TONE_MARKS = Object.freeze({
  "\u0304": 1,
  "\u0301": 2,
  "\u030c": 3,
  "\u0300": 4,
});

export function toneForPinyinSyllable(syllable) {
  const normalized = String(syllable ?? "").normalize("NFD").toLocaleLowerCase();
  for (const mark of normalized) {
    if (TONE_MARKS[mark]) return TONE_MARKS[mark];
  }
  return 5;
}

export function getPinyinTones(pinyin) {
  return String(pinyin ?? "").trim().split(/\s+/u).filter(Boolean).map(toneForPinyinSyllable);
}
