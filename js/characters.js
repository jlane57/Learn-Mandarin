import { getCardStatus } from "./status.js";

const KNOWN_STATUSES = new Set(["young", "mature", "mastered"]);
const STATUS_FILTERS = {
  unseen: new Set(["unseen"]),
  learning: new Set(["lapsed", "learning"]),
  mastered: new Set(["mastered"]),
};

export function getCharacterStatus(character, progress, now = new Date()) {
  return getCardStatus(
    typeof character?.hanzi === "string" ? `prod:${character.hanzi}` : undefined,
    progress,
    now,
  );
}

export function filterCharacters(
  items,
  { status = "all", startRank = 1, limit = 200, progress = null, now = new Date() } = {},
) {
  const allowedStatuses = STATUS_FILTERS[status];
  const filtered = [...items]
    .filter((character) => (
      Number.isInteger(character.rank)
      && typeof character.hanzi === "string"
      && (!allowedStatuses || allowedStatuses.has(getCharacterStatus(character, progress, now)))
    ))
    .sort((first, second) => first.rank - second.rank);
  const startIndex = filtered.findIndex((character) => character.rank >= startRank);
  const safeStart = startIndex < 0 ? filtered.length : startIndex;
  const safeLimit = Number.isFinite(Number(limit)) ? Math.max(0, Math.floor(Number(limit))) : 0;
  return filtered.slice(safeStart, safeStart + safeLimit);
}

export function countKnownCharacters(items, progress, now = new Date()) {
  return items.filter((character) => (
    KNOWN_STATUSES.has(getCharacterStatus(character, progress, now))
  )).length;
}
