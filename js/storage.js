export const STORAGE_KEY = "mandarin-learning-progress";
export const CURRENT_VERSION = 2;

export function createDefaultProgress() {
  return {
    version: CURRENT_VERSION,
    cards: {},
    settings: {
      newPerDay: 10,
      showPinyin: true,
      colorblindMode: true,
      libraryViewMode: "full",
      libraryContentMode: "words",
    },
    stats: {
      streak: 0,
      lastStudyDay: null,
      reviewsToday: 0,
    },
    lastBackup: null,
  };
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function hasProgressShape(value) {
  return value !== null
    && typeof value === "object"
    && !Array.isArray(value)
    && [1, CURRENT_VERSION].includes(value.version)
    && value.cards !== null
    && typeof value.cards === "object"
    && !Array.isArray(value.cards)
    && value.settings !== null
    && typeof value.settings === "object"
    && !Array.isArray(value.settings)
    && value.stats !== null
    && typeof value.stats === "object"
    && !Array.isArray(value.stats);
}

function isCurrentProgress(value) {
  return hasProgressShape(value) && value.version === CURRENT_VERSION;
}

function migrateProgress(value) {
  if (!hasProgressShape(value)) return null;
  const defaults = createDefaultProgress();
  const cards = {};
  Object.entries(value.cards).forEach(([cardId, card]) => {
    const migratedId = value.version === 1 && !cardId.startsWith("rec:") && !cardId.startsWith("prod:")
      ? `rec:${cardId}`
      : cardId;
    cards[migratedId] = { ...cards[migratedId], ...card };
  });
  return {
    ...defaults,
    ...value,
    version: CURRENT_VERSION,
    cards,
    settings: { ...defaults.settings, ...value.settings },
    stats: { ...defaults.stats, ...value.stats },
    lastBackup: value.lastBackup ?? null,
  };
}

export function loadProgress(storage) {
  const target = getStorage(storage);
  if (!target) return null;

  try {
    const saved = target.getItem(STORAGE_KEY);
    if (saved === null) return createDefaultProgress();

    const savedProgress = JSON.parse(saved);
    const progress = migrateProgress(savedProgress);
    if (!progress) return null;
    if (savedProgress.version !== CURRENT_VERSION) saveProgress(progress, target);
    return progress;
  } catch {
    return null;
  }
}

export function saveProgress(progress, storage) {
  const target = getStorage(storage);
  if (!target || !isCurrentProgress(progress)) return false;

  try {
    target.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function exportProgress(progress) {
  if (!isCurrentProgress(progress)) return null;
  try {
    return JSON.stringify(progress, null, 2);
  } catch {
    return null;
  }
}

export function importProgress(json, storage) {
  if (typeof json !== "string") return false;

  try {
    const progress = migrateProgress(JSON.parse(json));
    return progress !== null && saveProgress(progress, storage);
  } catch {
    return false;
  }
}
