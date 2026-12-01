import {
  exportProgress,
  importProgress,
  loadProgress,
  saveProgress,
} from "./storage.js";

const pages = [...document.querySelectorAll(".page")];
const navigationButtons = [...document.querySelectorAll("[data-page]")];
const colorblindToggle = document.querySelector("#colorblind-mode");
const backupMessage = document.querySelector("#backup-message");

let progress = loadProgress();
if (!progress) {
  document.querySelector("#export-progress").disabled = true;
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
  progress.settings.colorblindMode = colorblindToggle.checked;
  if (!saveProgress(progress)) {
    backupMessage.textContent = "Could not save this setting. Check browser storage availability.";
    return;
  }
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
  URL.revokeObjectURL(url);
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
    document.querySelector("#export-progress").disabled = false;
    backupMessage.textContent = "Progress backup imported.";
  } catch {
    backupMessage.textContent = "The selected file could not be read.";
  } finally {
    event.target.value = "";
  }
});
