import {
  exportProgress,
  importProgress,
  loadProgress,
  saveProgress,
} from "./storage.js";
import { createQuiz } from "./practice.js";
import { getStudyQueue, localStudyDay, recordReview } from "./study.js";
import { filterVocabulary } from "./vocabulary.js";

const pages = [...document.querySelectorAll(".page")];
const navigationButtons = [...document.querySelectorAll("[data-page]")];
const colorblindToggle = document.querySelector("#colorblind-mode");
const backupMessage = document.querySelector("#backup-message");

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

document.querySelector("#export-progress").addEventListener("click", () => {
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
    document.body.classList.toggle("colorblind-mode", colorblindToggle.checked);
    document.querySelector("#show-pinyin").checked = progress.settings.showPinyin !== false;
    document.querySelector("#new-per-day").value = String(progress.settings.newPerDay || 10);
    document.querySelector("#export-progress").disabled = false;
    colorblindToggle.disabled = false;
    document.querySelector("#show-pinyin").disabled = false;
    document.querySelector("#new-per-day").disabled = false;
    backupMessage.textContent = "Progress backup imported.";
    if (vocabulary.length) {
      startStudy();
      renderLibrary();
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
const practiceContent = document.querySelector("#practice-content");
const studyCard = document.querySelector("#study-card");
const studyEmpty = document.querySelector("#study-empty");
const studyAnswer = document.querySelector("#study-answer");
const studyMessage = document.querySelector("#study-message");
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
const practiceStandard = document.querySelector("#practice-standard");
const practiceLevel = document.querySelector("#practice-level");

let vocabulary = [];
let studySession = [];
let studyIndex = 0;
let currentStudyWord = null;
let libraryLimit = 50;
let quizQuestions = [];
let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;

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

function progressLabel(word) {
  const card = progress?.cards?.[word.id];
  if (!card || Number(card.reps) <= 0) return "Not started";
  return Number(card.interval) >= 14 ? "Young or mature" : "Learning";
}

function refreshOverview() {
  const today = localStudyDay();
  document.querySelector("#reviews-today").textContent =
    progress?.stats?.lastStudyDay === today ? String(progress.stats.reviewsToday || 0) : "0";
  document.querySelector("#streak-count").textContent = String(progress?.stats?.streak || 0);
  document.querySelector("#words-due").textContent = String(
    progress ? getStudyQueue(vocabulary, progress).length : 0,
  );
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
  studyWord.textContent = currentStudyWord.word;
  studyPinyin.textContent = currentStudyWord.pinyin || "Pinyin unavailable";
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
  vocabularyResults.replaceChildren();
  if (!visible.length) {
    vocabularyResults.append(makeElement("li", "empty-state", "No words match those filters."));
  }

  visible.forEach((word) => {
    const item = makeElement("li", "word-card");
    const heading = makeElement("h2", "word-hanzi", word.word);
    heading.lang = "zh";
    item.append(heading);
    item.append(makeElement("p", "word-pinyin", word.pinyin || "Pinyin unavailable"));
    const meanings = makeElement("ul", "meaning-list");
    (word.meanings?.length ? word.meanings : ["No English definition in the included sources."])
      .slice(0, 3)
      .forEach((meaning) => meanings.append(makeElement("li", "", meaning)));
    item.append(meanings);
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
    item.append(actions);
    vocabularyResults.append(item);
  });

  document.querySelector("#library-count").textContent =
    `Showing ${visible.length} of ${results.length.toLocaleString()} matching words.`;
  showMoreWords.hidden = visible.length >= results.length;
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

function speak(text) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    studyMessage.textContent = "Speech playback is not available in this browser.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  window.speechSynthesis.speak(utterance);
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
    return;
  }

  const question = quizQuestions[quizIndex];
  quizPosition.textContent = `Question ${quizIndex + 1} of ${quizQuestions.length} · Score ${quizScore}`;
  quizHeading.textContent = question.prompt;
  quizHeading.lang = question.direction === "english-to-chinese" ? "en" : "zh";
  question.choices.forEach((choice) => {
    const option = makeElement("button", "quiz-option", choice);
    option.type = "button";
    if (question.direction === "english-to-chinese") option.lang = "zh";
    option.addEventListener("click", () => {
      if (quizAnswered) return;
      quizAnswered = true;
      const correct = choice === question.answer;
      if (correct) quizScore += 1;
      quizOptions.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
        if (button.textContent === question.answer) button.classList.add("is-correct");
        else if (button === option && !correct) button.classList.add("is-incorrect");
      });
      quizFeedback.textContent = correct ? "Correct!" : `Not quite. The answer is ${question.answer}.`;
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
  quizQuestions = createQuiz(candidates, 10);
  quizIndex = 0;
  quizScore = 0;
  quizArea.hidden = false;
  if (!quizQuestions.length) {
    quizPosition.textContent = "";
    quizHeading.textContent = "No quiz questions are available for this level.";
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
    recordReview(updated, currentStudyWord.id, button.dataset.rating);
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
vocabularyResults.addEventListener("click", (event) => {
  const studyButton = event.target.closest("[data-study-word]");
  if (studyButton) {
    startStudy(studyButton.dataset.studyWord);
    setActivePage("study");
    return;
  }
  const listenButton = event.target.closest("[data-pronounce]");
  if (listenButton) speak(listenButton.dataset.pronounce);
});
document.querySelector("#start-practice").addEventListener("click", startQuiz);
practiceStandard.addEventListener("change", updatePracticeLevelOptions);
quizNext.addEventListener("click", () => {
  quizIndex += 1;
  renderQuiz();
});

async function loadVocabulary() {
  try {
    const response = await fetch("./data/vocab.json");
    if (!response.ok) throw new Error(`Vocabulary request failed (${response.status}).`);
    const dataset = await response.json();
    if (!Array.isArray(dataset.items) || dataset.items.length === 0) {
      throw new Error("The vocabulary file does not contain any words.");
    }
    vocabulary = dataset.items;
    datasetMessage.hidden = true;
    studyContent.hidden = false;
    libraryContent.hidden = false;
    practiceContent.hidden = false;
    updateLevelOptions();
    updatePracticeLevelOptions();
    startStudy();
    renderLibrary();
    refreshOverview();
  } catch (error) {
    datasetMessage.textContent = `Vocabulary could not be loaded: ${error.message} Serve this folder over HTTP (for example, run python3 -m http.server) and reload.`;
  }
}

document.querySelector("#export-progress").disabled = !progress;
if (!progress) {
  backupMessage.textContent = "Saved progress could not be read. It has not been overwritten.";
}
loadVocabulary();
