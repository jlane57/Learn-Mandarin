import {
  exportProgress,
  importProgress,
  loadProgress,
  saveProgress,
} from "./storage.js";
import { createQuiz, createTonePairQuiz, createToneQuiz } from "./practice.js";
import { getStudyQueue, localStudyDay, recordReview } from "./study.js";
import { getCardStatus } from "./status.js";
import { filterVocabulary } from "./vocabulary.js";
import { MAX_FREE_MISTAKES, ratingForWriting, selectWritingCharacters } from "./writing.js";
import { segmentChineseText } from "./reader.js";
import { getPinyinTones, toneForPinyinSyllable } from "./tones.js";
import {
  countKnownCharacters,
  filterCharacters,
  getCharacterStatus,
} from "./characters.js";
import {
  buildTatoebaSearchUrl,
  isTatoebaSentenceUrl,
  makeTatoebaCloze,
} from "./tatoeba.js";

// Tells the safety net in index.html that this script started.
window.__appStarted = true;

const pages = [...document.querySelectorAll(".page")];
const navigationButtons = [...document.querySelectorAll("[data-page]")];
const colorblindToggle = document.querySelector("#colorblind-mode");
const backupMessage = document.querySelector("#backup-message");
const backupReminder = document.querySelector("#backup-reminder");
const clearAppCacheButton = document.querySelector("#clear-app-cache");
const cacheMessage = document.querySelector("#cache-message");
const libraryViewMode = document.querySelector("#library-view-mode");
const libraryContentType = document.querySelector("#library-content-type");
const wordLibraryControls = document.querySelector("#word-library-controls");
const characterLibraryControls = document.querySelector("#character-library-controls");

let progress = loadProgress();
if (!progress) {
  document.querySelector("#export-progress").disabled = true;
  colorblindToggle.disabled = true;
  document.querySelector("#show-pinyin").disabled = true;
  document.querySelector("#new-per-day").disabled = true;
  backupMessage.textContent = "Saved progress could not be read. It has not been overwritten.";
} else {
  colorblindToggle.checked = progress.settings.colorblindMode !== false;
  document.body.classList.toggle("colorblind-mode", colorblindToggle.checked);
  libraryViewMode.value = progress.settings.libraryViewMode === "compact" ? "compact" : "full";
  libraryContentType.value = progress.settings.libraryContentMode === "characters" ? "characters" : "words";
}

navigationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedPage = button.dataset.page;
    pages.forEach((page) => {
      const active = page.id === selectedPage;
      page.hidden = !active;
    });
    navigationButtons.forEach((item) => {
      if (item === button) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
      if (selectedPage === "reader") renderReaderText();
    const heading = document.querySelector(`#${selectedPage}-title`);
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  });
});

colorblindToggle.addEventListener("change", () => {
  if (!progress) return;
  const updated = copyProgress(progress);
  updated.settings.colorblindMode = colorblindToggle.checked;
  if (!saveProgress(updated)) {
    backupMessage.textContent = "Could not save this setting. Check browser storage availability.";
    colorblindToggle.checked = progress.settings.colorblindMode !== false;
    return;
  }
  progress = updated;
  document.body.classList.toggle("colorblind-mode", colorblindToggle.checked);
  backupMessage.textContent = "Setting saved.";
});

clearAppCacheButton.addEventListener("click", async () => {
  clearAppCacheButton.disabled = true;
  cacheMessage.textContent = "Clearing cached app files…";

  try {
    if (!("caches" in window)) throw new Error("This browser does not support clearing app caches.");
    const cacheNames = await caches.keys();
    const appCacheNames = cacheNames.filter((name) => name.startsWith("learn-mandarin-"));
    await Promise.all(appCacheNames.map((name) => caches.delete(name)));

    if ("serviceWorker" in navigator) {
      const appScope = new URL("./", window.location.href).href;
      const registration = await navigator.serviceWorker.getRegistration(appScope);
      if (registration) await registration.unregister();
    }

    cacheMessage.textContent = "App cache cleared. Reloading…";
    window.location.reload();
  } catch (error) {
    console.error("Could not clear the app cache:", error);
    clearAppCacheButton.disabled = false;
    cacheMessage.textContent = "Could not clear the app cache. Try a hard refresh in your browser.";
  }
});

document.querySelector("#export-progress").addEventListener("click", () => {
  if (!progress) {
    backupMessage.textContent = "Progress could not be exported because it is unreadable.";
    return;
  }
  const updated = copyProgress(progress);
  updated.lastBackup = new Date().toISOString();
  if (!saveProgress(updated)) {
    backupMessage.textContent = "Progress could not be saved before export. Check browser storage availability.";
    return;
  }
  progress = updated;
  updateBackupReminder();
  const json = exportProgress(progress);
  if (!json) {
    backupMessage.textContent = "Progress could not be exported.";
    return;
  }

  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "mandarin-progress.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  backupMessage.textContent = "Progress backup downloaded.";
});

document.querySelector("#import-progress").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const json = await file.text();
    if (!importProgress(json)) {
      backupMessage.textContent = "That file is not a valid progress backup. Existing progress was not changed.";
      return;
    }
    progress = loadProgress();
    colorblindToggle.checked = progress.settings.colorblindMode !== false;
    libraryViewMode.value = progress.settings.libraryViewMode === "compact" ? "compact" : "full";
    libraryContentType.value =
      progress.settings.libraryContentMode === "characters" ? "characters" : "words";
    updateLibraryContentType();
    document.body.classList.toggle("colorblind-mode", colorblindToggle.checked);
    document.querySelector("#show-pinyin").checked = progress.settings.showPinyin !== false;
    document.querySelector("#new-per-day").value = String(progress.settings.newPerDay || 10);
    document.querySelector("#export-progress").disabled = false;
    colorblindToggle.disabled = false;
    document.querySelector("#show-pinyin").disabled = false;
    document.querySelector("#new-per-day").disabled = false;
    backupMessage.textContent = "Progress backup imported.";
    updateBackupReminder();
    if (vocabulary.length) {
      startStudy();
      renderLibrary();
      renderCharacterLibrary();
      renderSearch();
      renderReaderText();
      refreshOverview();
    }
  } catch {
    backupMessage.textContent = "The selected file could not be read.";
  } finally {
    event.target.value = "";
  }
});

const datasetMessage = document.querySelector("#dataset-message");
const studyContent = document.querySelector("#study-content");
const libraryContent = document.querySelector("#library-content");
const searchContent = document.querySelector("#search-content");
const practiceContent = document.querySelector("#practice-content");
const readerContent = document.querySelector("#reader-content");
const studyCard = document.querySelector("#study-card");
const studyEmpty = document.querySelector("#study-empty");
const studyAnswer = document.querySelector("#study-answer");
const studyMessage = document.querySelector("#study-message");
const reviewsForecast = document.querySelector("#reviews-forecast");
const leechSection = document.querySelector("#leech-section");
const leechList = document.querySelector("#leech-list");
const leechMessage = document.querySelector("#leech-message");
const studyPosition = document.querySelector("#study-position");
const studyLevel = document.querySelector("#study-level");
const studyWord = document.querySelector("#study-card-title");
const studyPinyin = document.querySelector("#study-pinyin");
const studyMeanings = document.querySelector("#study-meanings");
const revealAnswer = document.querySelector("#reveal-answer");
const restartStudy = document.querySelector("#restart-study");
const showPinyinToggle = document.querySelector("#show-pinyin");
const newPerDaySelect = document.querySelector("#new-per-day");
const searchInput = document.querySelector("#vocabulary-search");
const dictionarySearch = document.querySelector("#dictionary-search");
const standardFilter = document.querySelector("#standard-filter");
const levelFilter = document.querySelector("#level-filter");
const progressFilter = document.querySelector("#progress-filter");
const vocabularyResults = document.querySelector("#vocabulary-results");
const showMoreWords = document.querySelector("#show-more-words");
const quizArea = document.querySelector("#quiz-area");
const quizPosition = document.querySelector("#quiz-position");
const quizHeading = document.querySelector("#quiz-heading");
const quizOptions = document.querySelector("#quiz-options");
const quizFeedback = document.querySelector("#quiz-feedback");
const quizNext = document.querySelector("#quiz-next");
const quizAudio = document.querySelector("#quiz-audio");
const practiceStandard = document.querySelector("#practice-standard");
const practiceLevel = document.querySelector("#practice-level");
const practiceMode = document.querySelector("#practice-mode");
const quizSettings = document.querySelector("#quiz-settings");
const writingSettings = document.querySelector("#writing-settings");
const writingArea = document.querySelector("#writing-area");
const writingBoard = document.querySelector("#writing-board");
const writingPosition = document.querySelector("#writing-position");
const writingFeedback = document.querySelector("#writing-feedback");
const writingHint = document.querySelector("#writing-hint");
const writingReplay = document.querySelector("#writing-replay");
const writingNext = document.querySelector("#writing-next");
const writingSkip = document.querySelector("#writing-skip");
const writingCount = document.querySelector("#writing-count");
const writingMode = document.querySelector("#writing-mode");
const searchResults = document.querySelector("#search-results");
const searchCount = document.querySelector("#search-count");
const libraryMessage = document.querySelector("#library-message");
const characterLibraryMessage = document.querySelector("#character-library-message");
const searchMessage = document.querySelector("#search-message");
const readerInput = document.querySelector("#reader-input");
const readerMessage = document.querySelector("#reader-message");
const readerSegments = document.querySelector("#reader-segments");
const readerLookupMessage = document.querySelector("#reader-lookup-message");
const readerResults = document.querySelector("#reader-results");
const characterGrid = document.querySelector("#character-grid");
const characterStatusFilter = document.querySelector("#character-status-filter");
const characterRankInput = document.querySelector("#character-rank");
const characterProgress = document.querySelector("#character-progress");
const characterProgressLabel = document.querySelector("#character-progress-label");
const characterDialog = document.querySelector("#character-dialog");
const characterDialogTitle = document.querySelector("#character-dialog-title");
const characterDialogHanzi = document.querySelector("#character-dialog-hanzi");
const characterDialogRank = document.querySelector("#character-dialog-rank");
const characterDialogEntries = document.querySelector("#character-dialog-entries");
const characterDialogMessage = document.querySelector("#character-dialog-message");
const characterAnimationBoard = document.querySelector("#character-animation-board");
const characterNotes = document.querySelector("#character-notes");
const characterStudyButton = document.querySelector("#character-dialog-study");
const tatoebaSection = document.querySelector("#tatoeba-section");
const tatoebaMessage = document.querySelector("#tatoeba-message");
const tatoebaResults = document.querySelector("#tatoeba-results");
const tatoebaSearchLink = document.querySelector("#tatoeba-search-link");
const tatoebaClozeForm = document.querySelector("#tatoeba-cloze-form");
const tatoebaChineseSentence = document.querySelector("#tatoeba-chinese-sentence");
const tatoebaEnglishTranslation = document.querySelector("#tatoeba-english-translation");
const tatoebaContributor = document.querySelector("#tatoeba-contributor");
const tatoebaLicense = document.querySelector("#tatoeba-license");
const tatoebaSourceUrl = document.querySelector("#tatoeba-source-url");

let vocabulary = [];
let characters = [];
let characterLoadError = "";
let activeCharacter = null;
let activeTatoebaWord = "";
let studySession = [];
let studyIndex = 0;
let currentStudyWord = null;
let libraryLimit = 50;
let quizQuestions = [];
let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;
let quizAudioWord = null;
let writingCharacters = [];
let writingIndex = 0;
let writingWriter = null;
let writingComplete = false;
let writingHintVisible = false;
let writingMistakes = 0;
let writingHelped = false; // peeked at the model or replayed the strokes
let writingToken = 0; // changes per character so late callbacks from an old one are ignored
let hanziWriterPromise = null;
let characterLimit = 200;
let characterStartRank = 1;

const statusNames = {
  unseen: "Not started",
  lapsed: "Lapsed",
  learning: "Learning",
  young: "Young",
  mature: "Mature",
  mastered: "Mastered",
};
const statusSymbols = {
  unseen: "○",
  lapsed: "×",
  learning: "◷",
  young: "◵",
  mature: "●",
  mastered: "★",
};

function makeElement(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function copyProgress(value) {
  return JSON.parse(JSON.stringify(value));
}

function levelLabel(word) {
  const labels = [];
  if (word.hsk30Level != null) {
    labels.push(`HSK 3.0 ${word.hsk30Level === "7-9" ? "7–9" : word.hsk30Level}`);
  }
  if (word.hsk20Level != null) labels.push(`HSK 2.0 ${word.hsk20Level}`);
  return labels.join(" · ");
}

function renderPinyin(element, pinyin) {
  const fragment = document.createDocumentFragment();
  String(pinyin || "Pinyin unavailable").split(/(\s+)/u).forEach((part) => {
    if (!part.trim()) {
      fragment.append(document.createTextNode(part));
      return;
    }
    fragment.append(makeElement("span", `tone-${toneForPinyinSyllable(part)}`, part));
  });
  element.replaceChildren(fragment);
  element.lang = "zh-Latn";
}

function renderToneMarkedHanzi(element, word) {
  const characters = [...word.word];
  const tones = getPinyinTones(word.pinyin);
  if (!/^\p{Script=Han}+$/u.test(word.word) || characters.length !== tones.length) {
    element.textContent = word.word;
    return;
  }
  element.replaceChildren(...characters.map((character, index) => (
    makeElement("span", `tone-${tones[index]}`, character)
  )));
}

function progressLabel(word) {
  const card = progress?.cards?.[`rec:${word.id}`];
  if (!card || Number(card.reps) <= 0) return "Not started";
  return Number(card.interval) >= 14 ? "Young or mature" : "Learning";
}

function refreshOverview() {
  const today = localStudyDay();
  const now = new Date();
  document.querySelector("#reviews-today").textContent =
    progress?.stats?.lastStudyDay === today ? String(progress.stats.reviewsToday || 0) : "0";
  document.querySelector("#streak-count").textContent = String(progress?.stats?.streak || 0);
  document.querySelector("#words-due").textContent = String(
    progress ? getStudyQueue(vocabulary, progress).length : 0,
  );
  const weekEnd = now.getTime() + 7 * 24 * 60 * 60 * 1000;
  const dueInWeek = Object.values(progress?.cards ?? {}).filter((card) => {
    if (Number(card?.reps) <= 0) return false;
    const due = card.due ? Date.parse(card.due) : NaN;
    return !Number.isFinite(due) || due <= weekEnd;
  }).length;
  reviewsForecast.textContent = String(dueInWeek);
  renderLeeches();
}

function renderLeeches() {
  const leeches = Object.entries(progress?.cards ?? {})
    .filter(([, card]) => Number(card?.lapses) >= 8);
  leechList.replaceChildren();
  leechSection.hidden = !leeches.length;
  leeches.forEach(([cardId, card]) => {
    const item = makeElement("li", "word-card");
    const displayWord = cardId.startsWith("prod:")
      ? cardId.slice("prod:".length)
      : vocabulary.find((word) => word.id === cardId.replace(/^rec:/u, ""))?.word ?? cardId;
    item.append(makeElement("p", "word-meta", `${displayWord} · ${card.lapses} misses`));
    const label = makeElement("label", "field-label", "Mnemonic");
    const note = makeElement("textarea");
    note.rows = 2;
    note.value = String(card.notes ?? "");
    note.dataset.leechNote = cardId;
    label.append(note);
    const save = makeElement("button", "button button-secondary", "Save mnemonic");
    save.type = "button";
    save.dataset.saveMnemonic = cardId;
    item.append(label, save);
    leechList.append(item);
  });
}

function updateBackupReminder() {
  if (!progress) {
    backupReminder.textContent = "Backup reminders are unavailable because saved progress is unreadable.";
    return;
  }
  if (!progress?.lastBackup) {
    backupReminder.textContent = "No backup has been exported yet.";
    return;
  }
  const lastBackup = Date.parse(progress.lastBackup);
  if (!Number.isFinite(lastBackup)) {
    backupReminder.textContent = "The saved backup date is invalid. Export a fresh backup.";
    return;
  }
  const daysSinceBackup = Math.floor((Date.now() - lastBackup) / (24 * 60 * 60 * 1000));
  backupReminder.textContent = daysSinceBackup >= 14
    ? `Your last backup was ${daysSinceBackup} days ago. Export a fresh copy.`
    : `Last backup: ${new Date(lastBackup).toLocaleDateString()}.`;
}

function setActivePage(pageId) {
  navigationButtons.find((button) => button.dataset.page === pageId)?.click();
}

function renderStudyCard() {
  const id = studySession[studyIndex];
  currentStudyWord = vocabulary.find((word) => word.id === id) ?? null;
  studyCard.hidden = !currentStudyWord;
  studyEmpty.hidden = Boolean(currentStudyWord);
  restartStudy.hidden = Boolean(currentStudyWord);
  if (!currentStudyWord) {
    studyPosition.textContent = "";
    studyLevel.textContent = "";
    studyAnswer.hidden = true;
    revealAnswer.hidden = true;
    studyEmpty.textContent = studySession.length
      ? "Session complete. Nice work — come back when more cards are due."
      : "You're all caught up for now. New words and reviews will be ready when your daily limit or schedule allows.";
    return;
  }

  studyPosition.textContent = `Card ${studyIndex + 1} of ${studySession.length}`;
  studyLevel.textContent = levelLabel(currentStudyWord);
  renderToneMarkedHanzi(studyWord, currentStudyWord);
  renderPinyin(studyPinyin, currentStudyWord.pinyin);
  studyPinyin.hidden = progress?.settings?.showPinyin === false;
  studyMeanings.replaceChildren();
  (currentStudyWord.meanings?.length
    ? currentStudyWord.meanings
    : ["No English definition is available in the included sources."]
  ).forEach((meaning) => studyMeanings.append(makeElement("li", "", meaning)));
  studyAnswer.hidden = true;
  revealAnswer.hidden = false;
  refreshOverview();
}

function startStudy(wordId = null) {
  studySession = wordId ? [wordId] : (progress ? getStudyQueue(vocabulary, progress) : []);
  studyIndex = 0;
  studyMessage.textContent = "";
  renderStudyCard();
}

function renderLibrary() {
  if (!vocabulary.length) return;
  const results = filterVocabulary(vocabulary, {
    query: searchInput.value,
    standard: standardFilter.value,
    level: levelFilter.value,
    progressFilter: progressFilter.value,
    progress,
  });
  const visible = results.slice(0, libraryLimit);
  const compact = libraryViewMode.value === "compact";
  vocabularyResults.classList.toggle("compact-word-grid", compact);
  vocabularyResults.replaceChildren();
  if (!visible.length) {
    vocabularyResults.append(makeElement("li", "empty-state", "No words match those filters."));
  }

  visible.forEach((word) => vocabularyResults.append(renderWordCard(word, compact)));

  document.querySelector("#library-count").textContent =
    `Showing ${visible.length} of ${results.length.toLocaleString()} matching words.`;
  showMoreWords.hidden = visible.length >= results.length;
}

function renderCharacterLibrary() {
  const known = countKnownCharacters(characters, progress);
  characterProgress.max = characters.length || 3000;
  characterProgress.value = known;
  characterProgressLabel.textContent =
    `${known.toLocaleString()} / ${(characters.length || 3000).toLocaleString()} characters known`;
  characterGrid.replaceChildren();

  if (!characters.length) {
    characterLibraryMessage.textContent = characterLoadError || "Loading character frequency data…";
    document.querySelector("#show-more-characters").hidden = true;
    return;
  }

  const matches = filterCharacters(characters, {
    status: characterStatusFilter.value,
    startRank: characterStartRank,
    limit: characters.length,
    progress,
  });
  const visible = matches.slice(0, characterLimit);
  if (!visible.length) {
    characterLibraryMessage.textContent = "No characters match this status filter at or after the selected rank.";
  } else {
    characterLibraryMessage.textContent =
      `Showing ranks ${visible[0].rank.toLocaleString()}–${visible.at(-1).rank.toLocaleString()} of ${matches.length.toLocaleString()} matching characters.`;
    visible.forEach((character) => {
      const status = getCharacterStatus(character, progress);
      const item = makeElement("li", `character-tile status-${status}`);
      const button = makeElement("button", "");
      button.type = "button";
      button.dataset.characterRank = String(character.rank);
      button.setAttribute(
        "aria-label",
        `Rank ${character.rank}, ${character.hanzi}, ${statusNames[status]}. Open details.`,
      );
      const glyph = makeElement("span", "character-glyph", character.hanzi);
      glyph.lang = "zh";
      const rank = makeElement("span", "character-rank", String(character.rank));
      rank.setAttribute("aria-hidden", "true");
      const marker = makeElement("span", "character-status-mark", statusSymbols[status]);
      marker.setAttribute("aria-hidden", "true");
      button.append(glyph, rank, marker);
      item.append(button);
      characterGrid.append(item);
    });
  }
  document.querySelector("#show-more-characters").hidden = visible.length >= matches.length;
}

function updateLibraryContentType() {
  const characterMode = libraryContentType.value === "characters";
  wordLibraryControls.hidden = characterMode;
  characterLibraryControls.hidden = !characterMode;
  document.querySelector("#library-count").hidden = characterMode;
  libraryMessage.hidden = characterMode;
  vocabularyResults.hidden = characterMode;
  showMoreWords.hidden = characterMode || showMoreWords.hidden;
  characterLibraryMessage.hidden = !characterMode;
  characterGrid.hidden = !characterMode;
  document.querySelector("#show-more-characters").hidden = !characterMode;
  if (characterMode) renderCharacterLibrary();
  else renderLibrary();
}

function renderWordCard(word, compact = false, includeExamples = false) {
  const status = getCardStatus(`rec:${word.id}`, progress);
  const meanings = word.meanings?.length
    ? word.meanings
    : ["No English definition is available in the included sources."];
  if (compact) {
    const item = makeElement("li", `compact-word status-${status}`);
    const button = makeElement("button", "compact-word-button");
    button.type = "button";
    button.disabled = !word.meanings?.length;
    button.setAttribute(
      "aria-label",
      `${word.word}, ${meanings[0]}, ${statusNames[status]}`,
    );
    if (!button.disabled) button.dataset.studyWord = word.id;
    const character = makeElement("span", "compact-character", word.word);
    character.lang = "zh";
    const marker = makeElement("span", "compact-status-mark", statusSymbols[status]);
    marker.setAttribute("aria-hidden", "true");
    button.append(character, marker);
    item.append(button);
    return item;
  }

  const item = makeElement("li", "word-card");
  const heading = makeElement("h2", "word-hanzi", word.word);
  heading.lang = "zh";
  renderToneMarkedHanzi(heading, word);
  item.append(heading);
  const pinyin = makeElement("p", "word-pinyin");
  renderPinyin(pinyin, word.pinyin);
  item.append(pinyin);
  const meaningList = makeElement("ul", "meaning-list");
  meanings.slice(0, 3).forEach((meaning) => meaningList.append(makeElement("li", "", meaning)));
  item.append(meaningList);
  item.append(makeElement("p", "word-meta", `${levelLabel(word)} · ${progressLabel(word)}`));

  const actions = makeElement("div", "word-actions");
  const listen = makeElement("button", "icon-button", "Listen 🔊");
  listen.type = "button";
  listen.dataset.pronounce = word.word;
  listen.setAttribute("aria-label", `Listen to ${word.word}`);
  const study = makeElement("button", "button button-secondary", "Study this word");
  study.type = "button";
  study.dataset.studyWord = word.id;
  study.disabled = !word.meanings?.length;
  if (study.disabled) {
    study.textContent = "No definition to study";
    study.removeAttribute("data-study-word");
  }
  actions.append(listen, study);
  if (includeExamples && /\p{Script=Han}/u.test(word.word)) {
    const examples = makeElement("button", "button button-secondary", "Find Tatoeba examples");
    examples.type = "button";
    examples.dataset.tatoebaWord = word.word;
    actions.append(examples);
  }
  item.append(actions);
  return item;
}

function renderSearch() {
  if (!vocabulary.length) return;
  const query = dictionarySearch.value.trim();
  searchResults.replaceChildren();
  if (!query) {
    searchCount.textContent = "Type a Chinese word, pinyin, or English meaning to look it up.";
    return;
  }
  const results = filterVocabulary(vocabulary, { query, standard: "all" });
  const normalizedQuery = query.toLocaleLowerCase();
  results.sort((first, second) => {
    const rank = (word) => {
      if (word.word === query) return 0;
      if (word.pinyin?.toLocaleLowerCase() === normalizedQuery) return 1;
      if (word.meanings?.some((meaning) => meaning.toLocaleLowerCase() === normalizedQuery)) return 2;
      return 3;
    };
    return rank(first) - rank(second);
  });
  const visible = results.slice(0, 50);
  if (!visible.length) {
    searchResults.append(makeElement("li", "empty-state", "No matching words found."));
  } else {
    visible.forEach((word) => searchResults.append(renderWordCard(word, false, true)));
  }
  searchCount.textContent = results.length > visible.length
    ? `Showing ${visible.length} of ${results.length.toLocaleString()} matching words.`
    : `${results.length.toLocaleString()} matching ${results.length === 1 ? "word" : "words"}.`;
}

function openCharacterDialog(character) {
  activeCharacter = character;
  characterDialogTitle.textContent = `Character details · Rank ${character.rank}`;
  characterDialogHanzi.textContent = character.hanzi;
  characterDialogRank.textContent = `Frequency rank ${character.rank.toLocaleString()}`;
  characterDialogMessage.textContent = "";
  characterAnimationBoard.replaceChildren();
  characterNotes.value = progress?.cards?.[`prod:${character.hanzi}`]?.notes ?? "";
  characterNotes.disabled = !progress;
  document.querySelector("#save-character-notes").disabled = !progress;

  const entries = vocabulary.filter((word) => word.word === character.hanzi);
  characterDialogEntries.replaceChildren();
  if (!entries.length) {
    characterDialogEntries.append(
      makeElement("p", "message", "No exact dictionary entry for this character is available in the bundled vocabulary."),
    );
  } else {
    entries.forEach((word) => {
      const entry = makeElement("section", "character-entry");
      const pinyin = makeElement("p", "word-pinyin");
      renderPinyin(pinyin, word.pinyin);
      entry.append(pinyin);
      const meanings = makeElement("ul", "meaning-list");
      (word.meanings?.length ? word.meanings : ["Meaning unavailable in this entry."])
        .forEach((meaning) => meanings.append(makeElement("li", "", meaning)));
      entry.append(meanings);
      characterDialogEntries.append(entry);
    });
  }
  characterStudyButton.disabled = entries.length === 0;
  characterStudyButton.dataset.studyWord = entries[0]?.id ?? "";
  characterDialog.showModal();
}

async function animateCharacter(character) {
  characterDialogMessage.textContent = "Loading stroke order…";
  characterAnimationBoard.replaceChildren();
  try {
    const HanziWriter = await loadHanziWriter();
    characterDialogMessage.textContent = "";
    HanziWriter.create(characterAnimationBoard, character.hanzi, {
      width: 220,
      height: 220,
      padding: 18,
      strokeColor: "#245c49",
      radicalColor: "#245c49",
      highlightColor: "#d97735",
      outlineColor: "#d4ddd5",
      charDataLoader: loadCharacterStrokeData,
      onLoadCharDataError: () => {
        characterDialogMessage.textContent =
          `Stroke data for ${character.hanzi} could not be loaded. Check your connection and try again.`;
      },
    }).animateCharacter();
  } catch (error) {
    characterDialogMessage.textContent = `${error.message} Check your connection and try again.`;
  }
}

function showTatoebaExamples(word) {
  tatoebaSection.hidden = false;
  tatoebaResults.replaceChildren();
  tatoebaClozeForm.reset();
  activeTatoebaWord = word;
  tatoebaSearchLink.href = buildTatoebaSearchUrl(word);
  tatoebaSearchLink.textContent = `Open Tatoeba results for ${word}`;
  tatoebaMessage.textContent =
    `Search ${word} on Tatoeba, then paste a source sentence and its attribution below.`;
}

function renderTatoebaCloze(event) {
  event.preventDefault();
  tatoebaResults.replaceChildren();
  const sentence = tatoebaChineseSentence.value.trim();
  const translation = tatoebaEnglishTranslation.value.trim();
  const author = tatoebaContributor.value.trim();
  const license = tatoebaLicense.value;
  const sourceUrl = tatoebaSourceUrl.value.trim();
  const cloze = makeTatoebaCloze(sentence, activeTatoebaWord);
  if (!cloze) {
    tatoebaMessage.textContent = `The sentence must contain ${activeTatoebaWord}.`;
    return;
  }
  if (!translation || !author || !license || !isTatoebaSentenceUrl(sourceUrl)) {
    tatoebaMessage.textContent =
      "Enter the source translation, contributor, supported license, and official Tatoeba sentence URL.";
    return;
  }

  const item = makeElement("li", "tatoeba-entry");
  const prompt = makeElement("p", "tatoeba-chinese", cloze);
  prompt.lang = "zh";
  item.append(prompt, makeElement("p", "tatoeba-translation", translation));
  const answer = makeElement("input");
  answer.type = "text";
  answer.autocomplete = "off";
  answer.setAttribute("aria-label", `Type the missing word in ${sentence}`);
  const check = makeElement("button", "button button-secondary", "Check answer");
  check.type = "button";
  const feedback = makeElement("p", "message");
  feedback.setAttribute("role", "status");
  check.addEventListener("click", () => {
    feedback.textContent = answer.value.trim() === activeTatoebaWord
      ? "Correct!"
      : `Not quite. The missing word is ${activeTatoebaWord}.`;
  });
  item.append(answer, check, feedback);

  const attribution = makeElement(
    "p",
    "tatoeba-attribution",
    `${license} · Sentence by ${author} · `,
  );
  const source = makeElement("a", "", "Tatoeba source");
  source.href = sourceUrl;
  source.target = "_blank";
  source.rel = "noreferrer";
  attribution.append(source);
  const licenseLink = makeElement("a", "", "License details");
  licenseLink.href = license === "CC0 1.0"
    ? "https://creativecommons.org/publicdomain/zero/1.0/"
    : "https://creativecommons.org/licenses/by/2.0/fr/";
  licenseLink.target = "_blank";
  licenseLink.rel = "noreferrer";
  attribution.append(document.createTextNode(" · "), licenseLink);
  item.append(attribution);
  tatoebaResults.append(item);
  tatoebaMessage.textContent = "Cloze created from the sourced sentence. It is not saved to browser storage.";
}

function renderReaderText() {
  readerSegments.replaceChildren();
  if (!readerInput.value) {
    readerMessage.textContent = "";
    return;
  }
  let segments;
  try {
    segments = segmentChineseText(readerInput.value);
  } catch (error) {
    readerMessage.textContent = error.message;
    return;
  }
  readerMessage.textContent = "";
  segments.forEach((segment) => {
    if (!segment.isWordLike || !/\p{Script=Han}/u.test(segment.text)) {
      readerSegments.append(makeElement("span", "reader-punctuation", segment.text));
      return;
    }
    const matches = vocabulary.filter((word) => word.word === segment.text);
    const status = getCardStatus(matches[0] ? `rec:${matches[0].id}` : undefined, progress);
    const token = makeElement("button", `reader-token status-${status}`, segment.text);
    token.type = "button";
    token.lang = "zh";
    token.dataset.readerWord = segment.text;
    token.setAttribute("aria-label", `Look up ${segment.text}; status ${statusNames[status]}`);
    token.append(makeElement("span", "reader-status-mark", statusSymbols[status]));
    readerSegments.append(token);
  });
}

function lookupReaderWord(word) {
  const matches = vocabulary.filter((item) => item.word === word);
  readerResults.replaceChildren();
  if (!matches.length) {
    readerLookupMessage.textContent = "No exact match in the bundled vocabulary.";
    return;
  }
  readerLookupMessage.textContent =
    `${matches.length} matching ${matches.length === 1 ? "entry" : "entries"} for “${word}”.`;
  matches.forEach((item) => readerResults.append(renderWordCard(item)));
}

function updateLevelOptions() {
  const standard = standardFilter.value;
  const current = levelFilter.value;
  levelFilter.replaceChildren(new Option("All levels", "all"));
  const add = (name, value) => levelFilter.add(new Option(name, value));
  if (standard !== "hsk20") {
    ["1", "2", "3", "4", "5", "6", "7-9"].forEach((level) => {
      add(`HSK 3.0 ${level === "7-9" ? "7–9" : level}`, standard === "all" ? `h30:${level}` : level);
    });
  }
  if (standard !== "hsk30") {
    ["1", "2", "3", "4", "5", "6"].forEach((level) => {
      add(`HSK 2.0 ${level}`, standard === "all" ? `h20:${level}` : level);
    });
  }
  if ([...levelFilter.options].some((option) => option.value === current)) levelFilter.value = current;
}

function updatePracticeLevelOptions() {
  const standard = practiceStandard.value;
  const current = practiceLevel.value;
  practiceLevel.replaceChildren(new Option("All levels", "all"));
  const add = (name, value) => practiceLevel.add(new Option(name, value));
  if (standard !== "hsk20") {
    ["1", "2", "3", "4", "5", "6", "7-9"].forEach((level) => {
      add(`HSK 3.0 ${level === "7-9" ? "7–9" : level}`, standard === "all" ? `h30:${level}` : level);
    });
  }
  if (standard !== "hsk30") {
    ["1", "2", "3", "4", "5", "6"].forEach((level) => {
      add(`HSK 2.0 ${level}`, standard === "all" ? `h20:${level}` : level);
    });
  }
  if ([...practiceLevel.options].some((option) => option.value === current)) practiceLevel.value = current;
}

function speak(text, message = studyMessage) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    message.textContent = "Speech playback is not available in this browser.";
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  const chineseVoice = voices.find((voice) => voice.lang.toLocaleLowerCase().startsWith("zh"));
  if (!chineseVoice) {
    message.textContent = "No Chinese speech voice is available in this browser.";
    return;
  }
  message.textContent = "";
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.voice = chineseVoice;
  utterance.onerror = () => {
    message.textContent = "Speech playback failed. Check this device's voice settings.";
  };
  window.speechSynthesis.speak(utterance);
}

function loadHanziWriter() {
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (hanziWriterPromise) return hanziWriterPromise;

  hanziWriterPromise = new Promise((resolve, reject) => {
    const sources = [
      "https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.2/dist/hanzi-writer.min.js",
      "https://unpkg.com/hanzi-writer@3.7.2/dist/hanzi-writer.min.js",
    ];
    let sourceIndex = 0;
    const tryNextSource = () => {
      if (sourceIndex >= sources.length) {
        hanziWriterPromise = null;
        reject(new Error("HanziWriter could not be downloaded from the available CDNs."));
        return;
      }
      const script = document.createElement("script");
      script.src = sources[sourceIndex];
      sourceIndex += 1;
      script.async = true;
      script.addEventListener("load", () => {
        if (window.HanziWriter) {
          resolve(window.HanziWriter);
          return;
        }
        script.remove();
        tryNextSource();
      }, { once: true });
      script.addEventListener("error", () => {
        script.remove();
        tryNextSource();
      }, { once: true });
      document.head.append(script);
    };
    tryNextSource();
  });
  return hanziWriterPromise;
}

function loadCharacterStrokeData(character, onLoad, onError) {
  const encodedCharacter = encodeURIComponent(character);
  const sources = [
    `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodedCharacter}.json`,
    `https://unpkg.com/hanzi-writer-data@2.0.1/${encodedCharacter}.json`,
    `https://raw.githubusercontent.com/chanind/hanzi-writer-data/master/data/${encodedCharacter}.json`,
  ];

  const trySource = async (index, previousError = null) => {
    if (index >= sources.length) {
      onError(previousError ?? new Error(`No stroke data found for ${character}.`));
      return;
    }
    let data;
    try {
      const response = await fetch(sources[index]);
      if (!response.ok) throw new Error(`Stroke-data request failed (${response.status}).`);
      data = await response.json();
    } catch (error) {
      await trySource(index + 1, error);
      return;
    }
    onLoad(data);
  };
  void trySource(0);
}

function resetWritingBoard() {
  // Stop any quiz still listening on the old board, and invalidate its callbacks.
  try { writingWriter?.cancelQuiz?.(); } catch { /* the old board is being thrown away anyway */ }
  writingWriter = null;
  writingToken += 1;
  writingBoard.replaceChildren();
  return writingToken;
}

function finishWritingSession() {
  resetWritingBoard();
  writingPosition.textContent = "Session complete";
  writingFeedback.textContent = "Nice work! Start another session to practice more characters.";
  writingHint.disabled = true;
  writingReplay.disabled = true;
  writingSkip.disabled = true;
  writingNext.disabled = true;
}

function saveWritingResult(character) {
  writingComplete = true;
  writingNext.disabled = false;
  if (!progress) {
    writingFeedback.textContent =
      "Character complete, but progress cannot be saved because browser storage is unavailable or unreadable.";
    return;
  }

  const updated = copyProgress(progress);
  const rating = ratingForWriting(writingMistakes, writingHelped);
  try {
    recordReview(updated, `prod:${character}`, rating);
  } catch (error) {
    writingFeedback.textContent = `Character complete, but progress could not be scheduled: ${error.message}`;
    return;
  }
  if (!saveProgress(updated)) {
    writingFeedback.textContent =
      "Character complete, but progress could not be saved. Check browser storage availability.";
    return;
  }
  progress = updated;
  refreshOverview();
  renderLibrary();
  renderCharacterLibrary();
  renderSearch();
  writingFeedback.textContent = rating === "again"
    ? "Practice saved. This character is scheduled to review again soon."
    : rating === "hard"
      ? "Character complete. You used the model, so it will come back sooner."
      : "Character complete! Your stroke order was correct, and practice was saved.";
}

function startWritingQuiz(character, token) {
  writingWriter.quiz({
    showHintAfterMisses: MAX_FREE_MISTAKES,
    onMistake: () => {
      if (token !== writingToken) return;
      writingMistakes += 1;
      writingFeedback.textContent = writingMistakes >= MAX_FREE_MISTAKES
        ? "Three tries—watch the highlighted hint, then try the stroke again."
        : "Not quite. Check the stroke direction and try again.";
    },
    onCorrectStroke: () => {
      if (token !== writingToken) return;
      writingFeedback.textContent = "Good stroke! Keep going.";
    },
    onComplete: () => {
      if (token !== writingToken) return;
      saveWritingResult(character);
    },
  });
}

function renderWritingCharacter() {
  const token = resetWritingBoard();
  const character = writingCharacters[writingIndex];
  if (!character) {
    finishWritingSession();
    return;
  }

  writingPosition.textContent = `Character ${writingIndex + 1} of ${writingCharacters.length}`;
  writingComplete = false;
  writingMistakes = 0;
  writingHelped = false;
  writingFeedback.textContent = "Trace each stroke in the correct order.";
  writingNext.disabled = true;
  writingSkip.disabled = false;
  writingHint.disabled = false;
  writingReplay.disabled = false;
  writingHintVisible = false;
  writingHint.textContent = "Show model";

  writingWriter = window.HanziWriter.create(writingBoard, character, {
    width: 280,
    height: 280,
    padding: 18,
    showOutline: true,
    strokeAnimationSpeed: 1,
    delayBetweenStrokes: 150,
    drawingWidth: 24,
    strokeColor: "#245c49",
    radicalColor: "#245c49",
    highlightColor: "#d97735",
    outlineColor: "#d4ddd5",
    drawingColor: "#274f3b",
    charDataLoader: loadCharacterStrokeData,
    onLoadCharDataError: () => {
      if (token !== writingToken) return;
      writingFeedback.textContent =
        `Stroke data for ${character} could not be loaded. Check your connection, or skip this character.`;
      writingHint.disabled = true;
      writingReplay.disabled = true;
      writingNext.disabled = true;
      writingSkip.disabled = false;
    },
  });
  if (writingMode.value === "animation") {
    writingHint.disabled = true;
    writingReplay.disabled = false;
    writingWriter.animateCharacter({
      onComplete: () => {
        if (token !== writingToken) return;
        writingComplete = true;
        writingFeedback.textContent = "Animation complete. Continue when you're ready.";
        writingNext.disabled = false;
      },
    });
    return;
  }

  startWritingQuiz(character, token);
}

function replayWriting() {
  if (!writingWriter) return;
  const token = writingToken;
  const character = writingCharacters[writingIndex];
  if (writingMode.value === "animation" || writingComplete) {
    writingWriter.animateCharacter();
    return;
  }

  // Animating cancels a running quiz, so the quiz has to be started again
  // afterwards. Otherwise the character could never be finished.
  writingHelped = true;
  writingHintVisible = false;
  writingHint.textContent = "Show model";
  writingFeedback.textContent = "Watch the strokes…";
  writingWriter.animateCharacter({
    onComplete: () => {
      if (token !== writingToken || writingComplete) return;
      writingFeedback.textContent = "Your turn. Trace each stroke in the correct order.";
      startWritingQuiz(character, token);
    },
  });
}

async function startWriting(onlyCharacters = null) {
  writingCharacters = Array.isArray(onlyCharacters)
    ? [...new Set(onlyCharacters.filter((character) => /\p{Script=Han}/u.test(character)))]
    : selectWritingCharacters(vocabulary, {
      standard: practiceStandard.value,
      level: practiceLevel.value,
      count: Number(writingCount.value),
      progress,
      now: new Date(),
    });
  writingIndex = 0;
  writingComplete = false;
  quizArea.hidden = true;
  writingArea.hidden = false;
  resetWritingBoard();
  writingHint.disabled = true;
  writingReplay.disabled = true;
  writingSkip.disabled = true;
  writingNext.disabled = true;
  if (!writingCharacters.length) {
    writingPosition.textContent = "";
    writingFeedback.textContent =
      "No characters are available for this list and level. Choose a different filter.";
    return;
  }

  const startButton = document.querySelector("#start-writing");
  startButton.disabled = true;
  writingFeedback.textContent = "Loading stroke practice…";
  try {
    await loadHanziWriter();
    writingComplete = false;
    renderWritingCharacter();
  } catch (error) {
    writingFeedback.textContent = `${error.message} Check your connection and try again.`;
  } finally {
    startButton.disabled = false;
  }
}

function renderQuiz() {
  quizAnswered = false;
  quizOptions.replaceChildren();
  quizFeedback.textContent = "";
  quizNext.hidden = true;
  if (quizIndex >= quizQuestions.length) {
    quizPosition.textContent = "Quiz complete";
    quizHeading.textContent = `You scored ${quizScore} out of ${quizQuestions.length}.`;
    quizFeedback.textContent = "Choose another level or start again to keep practicing.";
    quizAudio.hidden = true;
    quizAudioWord = null;
    return;
  }

  const question = quizQuestions[quizIndex];
  quizPosition.textContent = `Question ${quizIndex + 1} of ${quizQuestions.length} · Score ${quizScore}`;
  quizHeading.textContent = question.prompt;
  quizHeading.lang = question.type ? "en" : question.direction === "english-to-chinese" ? "en" : "zh";
  quizAudio.hidden = !question.type;
  quizAudioWord = question.word ?? null;
  question.choices.forEach((choice) => {
    const choiceLabel = question.type === "tone"
      ? `Tone ${choice}`
      : question.type === "tone-pair"
        ? `Tone ${choice.replace("-", " + ")}`
        : choice;
    const option = makeElement("button", "quiz-option", choiceLabel);
    option.type = "button";
    option.dataset.answer = choice;
    if (question.direction === "english-to-chinese") option.lang = "zh";
    option.addEventListener("click", () => {
      if (quizAnswered) return;
      quizAnswered = true;
      const correct = option.dataset.answer === question.answer;
      if (correct) quizScore += 1;
      quizOptions.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
        if (button.dataset.answer === question.answer) button.classList.add("is-correct");
        else if (button === option && !correct) button.classList.add("is-incorrect");
      });
      const answerLabel = question.type === "tone"
        ? `Tone ${question.answer}`
        : question.type === "tone-pair"
          ? `Tone ${question.answer.replace("-", " + ")}`
          : question.answer;
      quizFeedback.textContent = correct ? "Correct!" : `Not quite. The answer is ${answerLabel}.`;
      quizNext.textContent = quizIndex + 1 === quizQuestions.length ? "See your score" : "Next question";
      quizNext.hidden = false;
    });
    quizOptions.append(option);
  });
}

function startQuiz() {
  const standard = practiceStandard.value;
  const level = practiceLevel.value;
  const candidates = vocabulary.filter((word) => {
    if (standard === "hsk30" && word.hsk30Level == null) return false;
    if (standard === "hsk20" && word.hsk20Level == null) return false;
    if (level === "all") return true;
    if (standard === "all") {
      const [list, value] = level.split(":");
      return list === "h20"
        ? String(word.hsk20Level) === value
        : String(word.hsk30Level) === value;
    }
    return String(standard === "hsk20" ? word.hsk20Level : word.hsk30Level) === level;
  });
  if (practiceMode.value === "tone") {
    quizQuestions = createToneQuiz(candidates, 10);
  } else if (practiceMode.value === "tone-pair") {
    quizQuestions = createTonePairQuiz(candidates, 10);
  } else {
    quizQuestions = createQuiz(candidates, 10);
  }
  quizIndex = 0;
  quizScore = 0;
  quizArea.hidden = false;
  if (!quizQuestions.length) {
    quizPosition.textContent = "";
    quizHeading.textContent = "No quiz questions are available for this level.";
    quizAudio.hidden = true;
    return;
  }
  renderQuiz();
}

function saveSettings(change) {
  if (!progress) {
    backupMessage.textContent = "Settings could not be saved because existing progress is unreadable.";
    return false;
  }
  const updated = copyProgress(progress);
  change(updated);
  if (!saveProgress(updated)) {
    backupMessage.textContent = "Could not save this setting. Check browser storage availability.";
    return false;
  }
  progress = updated;
  backupMessage.textContent = "Setting saved.";
  refreshOverview();
  renderStudyCard();
  renderLibrary();
  renderCharacterLibrary();
  renderSearch();
  return true;
}

document.querySelector("#reveal-answer").addEventListener("click", () => {
  studyAnswer.hidden = false;
  revealAnswer.hidden = true;
});
document.querySelector("#listen-study-word").addEventListener("click", () => {
  if (currentStudyWord) speak(currentStudyWord.word);
});
document.querySelectorAll("[data-rating]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!progress || !currentStudyWord) {
      studyMessage.textContent = "Review progress cannot be saved because browser storage is unavailable or unreadable.";
      return;
    }
    const updated = copyProgress(progress);
    recordReview(updated, `rec:${currentStudyWord.id}`, button.dataset.rating);
    if (!saveProgress(updated)) {
      studyMessage.textContent = "This review could not be saved. Check browser storage availability and try again.";
      return;
    }
    progress = updated;
    studyIndex += 1;
    studyMessage.textContent = "Review saved.";
    renderStudyCard();
    refreshOverview();
    renderLibrary();
  });
});
restartStudy.addEventListener("click", () => startStudy());

if (progress) {
  showPinyinToggle.checked = progress.settings.showPinyin !== false;
  newPerDaySelect.value = String(progress.settings.newPerDay || 10);
}
showPinyinToggle.addEventListener("change", () => {
  const enabled = showPinyinToggle.checked;
  if (!saveSettings((updated) => { updated.settings.showPinyin = enabled; })) {
    showPinyinToggle.checked = progress?.settings?.showPinyin !== false;
  }
});
libraryViewMode.addEventListener("change", () => {
  const mode = libraryViewMode.value;
  if (!saveSettings((updated) => { updated.settings.libraryViewMode = mode; })) {
    libraryViewMode.value = progress?.settings?.libraryViewMode === "compact" ? "compact" : "full";
  }
});
libraryContentType.addEventListener("change", () => {
  const mode = libraryContentType.value;
  if (!saveSettings((updated) => { updated.settings.libraryContentMode = mode; })) {
    libraryContentType.value =
      progress?.settings?.libraryContentMode === "characters" ? "characters" : "words";
  }
  updateLibraryContentType();
});
newPerDaySelect.addEventListener("change", () => {
  const amount = Number(newPerDaySelect.value);
  if (!saveSettings((updated) => { updated.settings.newPerDay = amount; })) {
    newPerDaySelect.value = String(progress?.settings?.newPerDay || 10);
  }
});

searchInput.addEventListener("input", () => {
  libraryLimit = 50;
  renderLibrary();
});
dictionarySearch.addEventListener("input", () => {
  searchMessage.textContent = "";
  tatoebaSection.hidden = true;
  tatoebaResults.replaceChildren();
  tatoebaMessage.textContent = "";
  renderSearch();
});
[levelFilter, progressFilter].forEach((control) => {
  control.addEventListener("change", () => {
    libraryLimit = 50;
    renderLibrary();
  });
});
standardFilter.addEventListener("change", () => {
  updateLevelOptions();
  libraryLimit = 50;
  renderLibrary();
});
showMoreWords.addEventListener("click", () => {
  libraryLimit += 50;
  renderLibrary();
});
characterStatusFilter.addEventListener("change", () => {
  characterStartRank = 1;
  characterRankInput.value = "1";
  renderCharacterLibrary();
});
document.querySelector("#jump-to-character-rank").addEventListener("click", () => {
  const rank = Number(characterRankInput.value);
  if (!Number.isInteger(rank) || rank < 1 || rank > (characters.length || 3000)) {
    characterLibraryMessage.textContent = `Enter a rank from 1 to ${characters.length || 3000}.`;
    return;
  }
  characterStartRank = rank;
  characterLimit = 200;
  renderCharacterLibrary();
  characterGrid.querySelector("button")?.scrollIntoView({ block: "center", behavior: "smooth" });
});
document.querySelector("#show-more-characters").addEventListener("click", () => {
  characterLimit += 200;
  renderCharacterLibrary();
});
characterGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-character-rank]");
  if (!button) return;
  const character = characters.find((item) => item.rank === Number(button.dataset.characterRank));
  if (character) openCharacterDialog(character);
});
function handleWordListClick(event) {
  const tatoebaButton = event.target.closest("[data-tatoeba-word]");
  if (tatoebaButton) {
    showTatoebaExamples(tatoebaButton.dataset.tatoebaWord);
    return;
  }
  const studyButton = event.target.closest("[data-study-word]");
  if (studyButton) {
    startStudy(studyButton.dataset.studyWord);
    setActivePage("study");
    return;
  }
  const listenButton = event.target.closest("[data-pronounce]");
  if (listenButton) {
    const message = event.currentTarget === searchResults ? searchMessage : libraryMessage;
    speak(listenButton.dataset.pronounce, message);
  }
}
vocabularyResults.addEventListener("click", handleWordListClick);
searchResults.addEventListener("click", handleWordListClick);
tatoebaClozeForm.addEventListener("submit", renderTatoebaCloze);
document.querySelector("#close-character-dialog").addEventListener("click", () => {
  characterDialog.close();
});
document.querySelector("#character-dialog-listen").addEventListener("click", () => {
  if (activeCharacter) speak(activeCharacter.hanzi, characterDialogMessage);
});
document.querySelector("#character-dialog-animate").addEventListener("click", () => {
  if (activeCharacter) animateCharacter(activeCharacter);
});
document.querySelector("#character-dialog-practice").addEventListener("click", () => {
  if (!activeCharacter) return;
  const character = activeCharacter.hanzi;
  characterDialog.close();
  practiceMode.value = "writing";
  practiceMode.dispatchEvent(new Event("change"));
  setActivePage("practice");
  startWriting([character]);
});
characterStudyButton.addEventListener("click", () => {
  const wordId = characterStudyButton.dataset.studyWord;
  if (!wordId) return;
  characterDialog.close();
  startStudy(wordId);
  setActivePage("study");
});
document.querySelector("#save-character-notes").addEventListener("click", () => {
  if (!progress || !activeCharacter) {
    characterDialogMessage.textContent = "Notes cannot be saved because progress is unreadable.";
    return;
  }
  const updated = copyProgress(progress);
  const cardId = `prod:${activeCharacter.hanzi}`;
  updated.cards[cardId] ??= { reps: 0, interval: 0, lapses: 0 };
  updated.cards[cardId].notes = characterNotes.value.trim();
  if (!saveProgress(updated)) {
    characterDialogMessage.textContent = "Notes could not be saved. Check browser storage availability.";
    return;
  }
  progress = updated;
  characterDialogMessage.textContent = "Notes saved.";
  renderCharacterLibrary();
});
document.querySelector("#start-practice").addEventListener("click", startQuiz);
document.querySelector("#start-writing").addEventListener("click", startWriting);
practiceStandard.addEventListener("change", updatePracticeLevelOptions);
practiceMode.addEventListener("change", () => {
  const writing = practiceMode.value === "writing";
  quizSettings.hidden = writing;
  writingSettings.hidden = !writing;
  const prompt = quizSettings.querySelector("p");
  const startButton = document.querySelector("#start-practice");
  if (practiceMode.value === "tone") {
    prompt.textContent = "Listen to each real vocabulary entry and identify its tone.";
    startButton.textContent = "Start tone quiz";
  } else if (practiceMode.value === "tone-pair") {
    prompt.textContent = "Listen to a two-syllable vocabulary entry and identify its tone pair.";
    startButton.textContent = "Start tone-pair drill";
  } else {
    prompt.textContent = "Ten quick multiple-choice questions alternate between Chinese and English.";
    startButton.textContent = "Start a quiz";
  }
  quizArea.hidden = true;
  writingArea.hidden = true;
});
quizAudio.addEventListener("click", () => {
  if (quizAudioWord) speak(quizAudioWord, quizFeedback);
});
quizNext.addEventListener("click", () => {
  quizIndex += 1;
  renderQuiz();
});
writingHint.addEventListener("click", () => {
  if (!writingWriter) return;
  writingHintVisible = !writingHintVisible;
  if (writingHintVisible) {
    writingHelped = true;
    writingWriter.showCharacter();
  } else {
    writingWriter.hideCharacter();
  }
  writingHint.textContent = writingHintVisible ? "Hide model" : "Show model";
});
writingReplay.addEventListener("click", replayWriting);
writingSkip.addEventListener("click", () => {
  if (!writingCharacters[writingIndex]) return;
  writingIndex += 1;
  writingComplete = false;
  renderWritingCharacter();
});
writingNext.addEventListener("click", () => {
  if (!writingComplete) return;
  writingIndex += 1;
  writingComplete = false;
  renderWritingCharacter();
});
leechList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-save-mnemonic]");
  if (!button) return;
  if (!progress) {
    leechMessage.textContent = "The mnemonic could not be saved because progress is unreadable.";
    return;
  }
  const updated = copyProgress(progress);
  const card = updated.cards[button.dataset.saveMnemonic];
  if (!card) {
    leechMessage.textContent = "That card no longer exists in saved progress.";
    return;
  }
  card.notes = button.closest("li").querySelector("[data-leech-note]").value.trim();
  if (!saveProgress(updated)) {
    leechMessage.textContent = "The mnemonic could not be saved. Check browser storage availability.";
    return;
  }
  progress = updated;
  leechMessage.textContent = "Mnemonic saved.";
  refreshOverview();
});
readerInput.addEventListener("input", renderReaderText);
readerSegments.addEventListener("click", (event) => {
  const token = event.target.closest("[data-reader-word]");
  if (token) lookupReaderWord(token.dataset.readerWord);
});

const VOCABULARY_TIMEOUT_MS = 30000;
const retryLoad = document.querySelector("#retry-load");

async function fetchVocabulary() {
  // A request that never finishes would leave "Loading…" on screen forever,
  // so give up after a while and let the person retry.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VOCABULARY_TIMEOUT_MS);
  try {
    const response = await fetch("./data/vocab.json", { signal: controller.signal });
    if (!response.ok) throw new Error(`The vocabulary file request failed (HTTP ${response.status}).`);
    const dataset = await response.json();
    if (!Array.isArray(dataset.items) || dataset.items.length === 0) {
      throw new Error("The vocabulary file does not contain any words.");
    }
    return dataset.items;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Loading took longer than 30 seconds. Check your connection.");
    if (error instanceof SyntaxError) throw new Error("The vocabulary file could not be read (it may be damaged or cut off).");
    if (error instanceof TypeError) throw new Error("The network request failed. Check your connection.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function showVocabularyError(message) {
  datasetMessage.hidden = false;
  datasetMessage.textContent = message;
  retryLoad.hidden = false;
}

async function loadVocabulary() {
  retryLoad.hidden = true;
  datasetMessage.hidden = false;
  datasetMessage.textContent = "Loading vocabulary… (a one-time download of about 2.5 MB)";

  try {
    vocabulary = await fetchVocabulary();
  } catch (error) {
    const hint = location.protocol === "file:"
      ? " This page was opened as a file. Serve the folder over HTTP instead (for example, run python3 -m http.server)."
      : "";
    showVocabularyError(`Vocabulary could not be loaded: ${error.message}${hint}`);
    return;
  }

  try {
    datasetMessage.hidden = true;
    retryLoad.hidden = true;
    studyContent.hidden = false;
    libraryContent.hidden = false;
    searchContent.hidden = false;
    practiceContent.hidden = false;
    readerContent.hidden = false;
    updateLevelOptions();
    updatePracticeLevelOptions();
    updateLibraryContentType();
    startStudy();
    renderSearch();
    renderReaderText();
    refreshOverview();
    window.__vocabularyLoaded = true;
  } catch (error) {
    // The data loaded, but drawing the page failed. Say that, with the cause.
    showVocabularyError(`The vocabulary loaded, but the page could not be drawn: ${error.message}`);
  }
}

retryLoad.addEventListener("click", loadVocabulary);

async function loadCharacterData() {
  try {
    const response = await fetch("./data/characters.json");
    if (!response.ok) throw new Error(`Character data request failed (${response.status}).`);
    const dataset = await response.json();
    if (!Array.isArray(dataset.items) || dataset.items.length === 0) {
      throw new Error("The character file does not contain ranked characters.");
    }
    characters = dataset.items;
    characterLoadError = "";
  } catch (error) {
    characters = [];
    characterLoadError = `Character data could not be loaded: ${error.message}`;
  }
  renderCharacterLibrary();
}

document.querySelector("#export-progress").disabled = !progress;
if (!progress) {
  backupMessage.textContent = "Saved progress could not be read. It has not been overwritten.";
}
updateBackupReminder();
loadVocabulary();
loadCharacterData();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.error("Service worker registration failed:", error);
  });
}
