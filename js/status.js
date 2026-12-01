const STATUS = Object.freeze({
  unseen: "unseen",
  lapsed: "lapsed",
  learning: "learning",
  young: "young",
  mature: "mature",
  mastered: "mastered",
});

const DAY_MS = 24 * 60 * 60 * 1000;

function timestamp(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value);
  if (value instanceof Date) return value.getTime();
  return NaN;
}

function recentlyLapsed(card, now) {
  if (Number(card.lapses) <= 0 || !card.last) return false;
  const last = timestamp(card.last);
  const elapsed = timestamp(now) - last;
  return Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= DAY_MS;
}

export function getCardStatus(cardId, progress, now = new Date()) {
  if (typeof cardId !== "string" || !progress?.cards) return STATUS.unseen;
  const card = progress.cards[cardId];
  if (!card || typeof card !== "object") return STATUS.unseen;

  const reps = Number(card.reps);
  if (!Number.isFinite(reps) || reps <= 0) return STATUS.unseen;
  if (recentlyLapsed(card, now)) return STATUS.lapsed;

  const interval = Number(card.interval);
  if (!Number.isFinite(interval) || interval < 0) return STATUS.unseen;
  if (interval < 3) return STATUS.learning;
  if (interval < 14) return STATUS.young;
  if (interval < 30) return STATUS.mature;
  return STATUS.mastered;
}
