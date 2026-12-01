# Learn-Mandarin

A free, static Mandarin learning website. It uses plain HTML, CSS, and vanilla
JavaScript modules; there is no build step.

## Run locally

Serve this directory over HTTP (ES modules and the JSON datasets are loaded by
the browser):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app has no sign-up or API key. The app
shell, vocabulary, and ranked character list are cached for offline use.
HanziWriter is loaded from jsDelivr or unpkg when you use writing practice, and
stroke data has an upstream repository fallback. Tatoeba examples are fetched
only when requested, so both features need an internet connection.

Run the unit tests with `npm test` (Node.js is required for tests only).

## Learning features

- **Study:** due reviews and daily-limited new cards, with Again/Hard/Good/Easy
  scheduling, streaks, tone-colored characters and pinyin, and saved review
  progress.
- **Library:** search Chinese, pinyin, and English meanings; filter by HSK
  standard, level, or review progress; switch word entries between full and
  compact views; browse the top 3,000 frequency-ranked characters in a
  status-colored grid with status filters, rank jumping, notes, audio, animation,
  writing practice, and study-deck actions.
- **Search:** look up Chinese, pinyin, or English in the full vocabulary corpus;
  open the official Tatoeba search for an entry and make cloze practice from
  copied sentences with contributor, license, and source attribution.
- **Practice:** multiple-choice vocabulary and tone-listening quizzes, two-tone
  drills, and HanziWriter stroke-order writing sessions with animation and quiz
  modes, separately scheduled production cards, and hints after three mistakes.
- **Reader:** paste Chinese text and tap `Intl.Segmenter`-split words for
  dictionary matches.
- **Pronunciation:** browser speech synthesis when supported by the device.
- **Settings:** pinyin visibility, daily new-card limit, accessible status
  symbols, JSON progress backup/restore, and backup reminders.
- **Installable:** a web app manifest and service worker cache the static app
  shell, vocabulary, and character-frequency list. External libraries and API
  results are not cached.
- **Study quality of life:** next-week review forecast and mnemonic notes for
  cards missed eight or more times, plus cloze exercises from sourced Tatoeba
  examples.

See [About and credits](./about.html) and [`data/NOTICE.md`](data/NOTICE.md)
for source and license information. Tatoeba searches open only after the learner
selects “Find Tatoeba examples”; pasted sentence text is not stored. There are
no analytics or background requests. Measure words and radical/component
breakdowns are omitted because no sourced dataset for them is bundled.

The bundled dataset combines HSK 3.0 (2025 outline) and HSK 2.0 (2009 standard)
lists. It contains 11,111 unique words, pinyin, levels, parts of speech where
available, and English meanings sourced from HSK 2.0 official glosses or
CC-CEDICT. Some entries do not have a source gloss; the app marks those
explicitly rather than inventing one. The merged dataset and required notices
are in `data/`; see [`data/NOTICE.md`](data/NOTICE.md) for attribution and
license details.

## Progress backups

Progress is stored in the browser's local storage. Use Settings to export a
JSON backup or import one. A missing saved record starts with empty defaults;
unreadable or invalid saved data is left untouched.
