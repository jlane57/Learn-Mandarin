import { review } from "./scheduler.js";

export function localStudyDay(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isDue(card, now) {
  if (!card.due) return true;
  const due = Date.parse(card.due);
  return !Number.isFinite(due) || due <= now.getTime();
}

export function getStudyQueue(items, progress, now = new Date()) {
  if (!progress?.cards || !progress?.settings) return [];
  const studyableItems = items.filter((item) => item.meanings?.length > 0);

  const due = studyableItems
    .filter((item) => {
      const card = progress.cards[`rec:${item.id}`];
      return card && Number(card.reps) > 0 && isDue(card, now);
    })
    .sort((left, right) => {
      const leftDue = Date.parse(progress.cards[`rec:${left.id}`].due) || 0;
      const rightDue = Date.parse(progress.cards[`rec:${right.id}`].due) || 0;
      return leftDue - rightDue;
    });

  const today = localStudyDay(now);
  const introducedToday = Object.entries(progress.cards)
    .filter(([cardId, card]) => (
      !cardId.startsWith("prod:") && card?.introducedOn === today
    )).length;
  const configuredLimit = Number(progress.settings.newPerDay);
  const dailyLimit = Number.isFinite(configuredLimit)
    ? Math.max(0, Math.min(100, configuredLimit))
    : 10;
  const newLimit = Math.max(0, dailyLimit - introducedToday);
  const unseen = studyableItems
    .filter((item) => (
      !progress.cards[`rec:${item.id}`] || Number(progress.cards[`rec:${item.id}`].reps) <= 0
    ))
    .slice(0, newLimit);

  return [...due, ...unseen].map((item) => item.id);
}

export function recordReview(progress, cardId, rating, now = new Date()) {
  if (!progress?.cards || !progress?.stats || !progress?.settings) {
    throw new TypeError("A valid progress record is required.");
  }
  const day = localStudyDay(now);
  const previous = progress.cards[cardId] ?? {};
  progress.cards[cardId] = review(previous, rating, now);

  const previousDay = progress.stats.lastStudyDay;
  if (previousDay !== day) {
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    progress.stats.streak = previousDay === localStudyDay(yesterday)
      ? (Number(progress.stats.streak) || 0) + 1
      : 1;
    progress.stats.lastStudyDay = day;
    progress.stats.reviewsToday = 1;
  } else {
    progress.stats.reviewsToday = (Number(progress.stats.reviewsToday) || 0) + 1;
  }

  return progress.cards[cardId];
}
