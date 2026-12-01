export const STORAGE_KEY = "mandarin-learning-progress";
export const CURRENT_VERSION = 1;

export function createDefaultProgress() {
  return {
    version: CURRENT_VERSION,
    cards: {},
    settings: {
      newPerDay: 10,
      showPinyin: true,
      colorblindMode: true,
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

function isProgress(value) {
  return value !== null
    && typeof value === "object"
    && !Array.isArray(value)
    && value.version === CURRENT_VERSION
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

export function loadProgress(storage) {
  const target = getStorage(storage);
  if (!target) return null;

  try {
    const saved = target.getItem(STORAGE_KEY);
    if (saved === null) return createDefaultProgress();

    const progress = JSON.parse(saved);
    return isProgress(progress) ? progress : null;
  } catch {
    return null;
  }
}

export function saveProgress(progress, storage) {
  const target = getStorage(storage);
  if (!target || !isProgress(progress)) return false;

  try {
    target.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function exportProgress(progress) {
  if (!isProgress(progress)) return null;
  try {
    return JSON.stringify(progress, null, 2);
  } catch {
    return null;
  }
}

export function importProgress(json, storage) {
  if (typeof json !== "string") return false;

  try {
    const progress = JSON.parse(json);
    return isProgress(progress) && saveProgress(progress, storage);
  } catch {
    return false;
  }
}
