const DAY_MS = 24 * 60 * 60 * 1000;

const REVIEW_INTERVALS = Object.freeze({
  again: 10 / (24 * 60),
  hard: 1,
  good: 3,
  easy: 7,
});

function localDay(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function review(card = {}, rating, now = new Date()) {
  if (!Object.hasOwn(REVIEW_INTERVALS, rating)) {
    throw new RangeError(`Unsupported review rating: ${rating}`);
  }
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new TypeError("A valid review date is required.");
  }

  const previous = card && typeof card === "object" ? card : {};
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
  return {
    ...previous,
    reps,
    interval,
    lapses: (Number(previous.lapses) || 0) + (rating === "again" ? 1 : 0),
    firstSeen: previous.firstSeen ?? last,
    introducedOn: previous.introducedOn ?? localDay(now),
    last,
    due: new Date(now.getTime() + interval * DAY_MS).toISOString(),
  };
}
