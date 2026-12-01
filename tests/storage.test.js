import test from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultProgress,
  exportProgress,
  importProgress,
  loadProgress,
  saveProgress,
  STORAGE_KEY,
} from "../js/storage.js";

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("missing progress returns defaults without writing them", () => {
  const storage = memoryStorage();
  assert.deepEqual(loadProgress(storage), createDefaultProgress());
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test("corrupt or unsupported saved data is not replaced with defaults", () => {
  const storage = memoryStorage({ [STORAGE_KEY]: "not json" });
  assert.equal(loadProgress(storage), null);
  assert.equal(storage.getItem(STORAGE_KEY), "not json");
});

test("version 1 progress migrates recognition cards without losing schedules", () => {
  const legacy = {
    version: 1,
    cards: { "hsk:爱": { reps: 3, interval: 7, due: "2026-01-03T00:00:00.000Z" } },
    settings: { newPerDay: 15, showPinyin: false, colorblindMode: true },
    stats: { streak: 2, lastStudyDay: "2026-01-01", reviewsToday: 1 },
    lastBackup: null,
  };
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify(legacy) });
  const migrated = loadProgress(storage);

  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.cards["rec:hsk:爱"], legacy.cards["hsk:爱"]);
  assert.equal(migrated.settings.newPerDay, 15);
  assert.equal(migrated.settings.libraryViewMode, "full");
  assert.equal(migrated.settings.libraryContentMode, "words");
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).version, 2);
});

test("progress can be exported and imported as versioned JSON", () => {
  const storage = memoryStorage();
  const progress = createDefaultProgress();
  progress.cards["rec:word"] = { reps: 1, interval: 1 };
  const backup = exportProgress(progress);

  assert.equal(importProgress(backup, storage), true);
  assert.deepEqual(loadProgress(storage), progress);
});

test("invalid imports and storage errors fail without throwing", () => {
  const storage = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); },
  };
  assert.equal(loadProgress(storage), null);
  assert.equal(saveProgress(createDefaultProgress(), storage), false);
  assert.equal(importProgress("{", storage), false);
  assert.equal(importProgress(JSON.stringify({ version: 99 }), storage), false);
});
