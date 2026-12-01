function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

function matchesLevel(item, standard, level) {
  if (level === "all") return true;

  if (standard === "all") {
    const [list, value] = level.split(":");
    if (list === "h20") return String(item.hsk20Level) === value;
    if (list === "h30") return String(item.hsk30Level) === value;
    return false;
  }

  if (standard === "hsk20") return String(item.hsk20Level) === level;
  return String(item.hsk30Level) === level;
}

function matchesProgress(item, filter, progress) {
  if (filter === "all") return true;
  const card = progress?.cards?.[item.id];
  const reps = Number(card?.reps) || 0;
  const interval = Number(card?.interval) || 0;
  if (filter === "new") return reps <= 0;
  if (filter === "learning") return reps > 0 && interval < 14;
  if (filter === "learned") return reps > 0 && interval >= 14;
  return true;
}

export function filterVocabulary(items, options = {}) {
  const {
    query = "",
    standard = "hsk30",
    level = "all",
    progressFilter = "all",
    progress = null,
  } = options;
  const term = normalizeText(query.trim());
  const compactTerm = term.replace(/\s+/gu, "");

  return items.filter((item) => {
    if (standard === "hsk30" && item.hsk30Level == null) return false;
    if (standard === "hsk20" && item.hsk20Level == null) return false;
    if (!matchesLevel(item, standard, level)) return false;
    if (!matchesProgress(item, progressFilter, progress)) return false;
    if (!term) return true;

    const searchable = normalizeText([
      item.word,
      item.pinyin,
      item.pinyinNumeric,
      ...(item.meanings ?? []),
      ...(item.partOfSpeech ?? []),
    ].join(" "));
    return searchable.includes(term) || searchable.replace(/\s+/gu, "").includes(compactTerm);
  });
}
