import { filterVocabulary } from "./vocabulary.js";

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function selectWritingCharacters(
  items,
  {
    standard = "hsk30",
    level = "all",
    count = 10,
    progress = null,
    now = new Date(),
    random = Math.random,
  } = {},
) {
  const eligibleWords = filterVocabulary(items, { standard, level });
  const characters = [...new Set(
    eligibleWords.flatMap((item) => [...item.word]).filter((character) => /\p{Script=Han}/u.test(character)),
  )];
  const limit = Number.isFinite(Number(count)) ? Math.max(0, Math.floor(Number(count))) : 0;
  const cardFor = (character) => progress?.cards?.[`prod:${character}`];
  const due = characters
    .filter((character) => {
      const card = cardFor(character);
      const dueAt = card?.due ? Date.parse(card.due) : NaN;
      return Number(card?.reps) > 0 && (!Number.isFinite(dueAt) || dueAt <= now.getTime());
    })
    .sort((first, second) => (
      (Date.parse(cardFor(first)?.due) || 0) - (Date.parse(cardFor(second)?.due) || 0)
    ));
  const seen = new Set(due);
  const unseen = shuffled(characters.filter((character) => {
    const card = cardFor(character);
    return !seen.has(character) && (!card || Number(card.reps) <= 0);
  }), random);
  const seenCharacters = new Set([...seen, ...unseen]);
  const otherReviews = shuffled(
    characters.filter((character) => !seenCharacters.has(character)),
    random,
  );
  return [...due, ...unseen, ...otherReviews].slice(0, limit);
}

// Mistakes allowed before Hanzi Writer shows its own hint, and before a
// character counts as failed.
export const MAX_FREE_MISTAKES = 3;

// How a finished writing attempt is scheduled: failed, finished with help, or clean.
export function ratingForWriting(mistakes, usedHelp = false) {
  if (Number(mistakes) >= MAX_FREE_MISTAKES) return "again";
  return usedHelp ? "hard" : "good";
}
