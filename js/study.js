const DAY_MS = 24 * 60 * 60 * 1000;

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
      const card = progress.cards[item.id];
      return card && Number(card.reps) > 0 && isDue(card, now);
    })
    .sort((left, right) => {
      const leftDue = Date.parse(progress.cards[left.id].due) || 0;
      const rightDue = Date.parse(progress.cards[right.id].due) || 0;
      return leftDue - rightDue;
    });

  const today = localStudyDay(now);
  const introducedToday = Object.values(progress.cards)
    .filter((card) => card?.introducedOn === today).length;
  const configuredLimit = Number(progress.settings.newPerDay);
  const dailyLimit = Number.isFinite(configuredLimit)
    ? Math.max(0, Math.min(100, configuredLimit))
    : 10;
  const newLimit = Math.max(0, dailyLimit - introducedToday);
  const unseen = studyableItems
    .filter((item) => !progress.cards[item.id] || Number(progress.cards[item.id].reps) <= 0)
    .slice(0, newLimit);

  return [...due, ...unseen].map((item) => item.id);
}

const REVIEW_INTERVALS = Object.freeze({
  again: 10 / (24 * 60),
  hard: 1,
  good: 3,
  easy: 7,
});

export function recordReview(progress, cardId, rating, now = new Date()) {
  if (!progress?.cards || !progress?.stats || !progress?.settings) {
    throw new TypeError("A valid progress record is required.");
  }
  if (!Object.hasOwn(REVIEW_INTERVALS, rating)) {
    throw new RangeError(`Unsupported review rating: ${rating}`);
  }

  const day = localStudyDay(now);
  const previous = progress.cards[cardId] ?? {};
  const reps = (Number(previous.reps) || 0) + 1;
  const previousInterval = Math.max(0, Number(previous.interval) || 0);
  let interval = REVIEW_INTERVALS[rating];

  if (rating === "hard" && previous.reps > 0) {
    interval = Math.max(REVIEW_INTERVALS.hard, previousInterval * 1.2);
  } else if (rating === "good" && previous.reps > 0) {
    interval = Math.max(REVIEW_INTERVALS.good, previousInterval * 2);
  } else if (rating === "easy" && previous.reps > 0) {
    interval = Math.max(REVIEW_INTERVALS.easy, previousInterval * 2.5);
  }

  const last = now.toISOString();
  progress.cards[cardId] = {
    ...previous,
    reps,
    interval,
    lapses: (Number(previous.lapses) || 0) + (rating === "again" ? 1 : 0),
    firstSeen: previous.firstSeen ?? last,
    introducedOn: previous.introducedOn ?? day,
    last,
    due: new Date(now.getTime() + interval * DAY_MS).toISOString(),
  };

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
