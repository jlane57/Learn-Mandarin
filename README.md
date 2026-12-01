# Learn-Mandarin

A free, static Mandarin learning website. It uses plain HTML, CSS, and vanilla
JavaScript modules; there is no build step.

## Run locally

Serve this directory over HTTP (ES modules and the vocabulary JSON are loaded by
the browser):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app has no sign-up or API key. The app
shell and vocabulary are cached for offline use. HanziWriter and its stroke data
are loaded from jsDelivr only when you start writing practice, so that feature
requires an internet connection.

Run the unit tests with `npm test` (Node.js is required for tests only).

## Learning features

- **Study:** due reviews and daily-limited new cards, with Again/Hard/Good/Easy
  scheduling, streaks, tone-colored characters and pinyin, and saved review
  progress.
- **Library:** search Chinese, pinyin, and English meanings; filter by HSK
  standard, level, or review progress; switch between full details and a compact
  status-colored character grid.
- **Search:** look up Chinese, pinyin, or English in the full vocabulary corpus.
- **Practice:** ten-question multiple-choice quizzes and HanziWriter stroke-order
  writing sessions with animation and quiz modes, vocabulary list and level
  filters, separately scheduled production cards, and hints after three
  handwriting mistakes.
- **Reader:** paste Chinese text and tap `Intl.Segmenter`-split words for
  dictionary matches.
- **Pronunciation:** browser speech synthesis when supported by the device.
- **Settings:** pinyin visibility, daily new-card limit, accessible status
  symbols, JSON progress backup/restore, and backup reminders.
- **Installable:** a web app manifest and service worker cache the static app
  shell and vocabulary. The HanziWriter CDN is not cached.
- **Study quality of life:** next-week review forecast and mnemonic notes for
  cards missed eight or more times.

See [About and credits](./about.html) and [`data/NOTICE.md`](data/NOTICE.md)
for source and license information. Character frequency rankings and Tatoeba
sentences are not included because their source datasets are not present; the
site does not fabricate those data.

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
