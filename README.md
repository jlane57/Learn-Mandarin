# Learn-Mandarin

A free, static Mandarin learning website. It uses plain HTML, CSS, and vanilla
JavaScript modules; there is no build step or runtime dependency.

## Run locally

Serve this directory over HTTP (ES modules and the vocabulary JSON are loaded by
the browser):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app has no build step, sign-up, API key, or runtime dependency. It makes no
third-party requests; the vocabulary is bundled locally with the site.

Run the unit tests with `npm test` (Node.js is required for tests only).

## Learning features

- **Study:** due reviews and daily-limited new cards, with Again/Hard/Good/Easy
  scheduling, streaks, and saved review progress.
- **Library:** search Chinese, pinyin, and English meanings; filter by HSK
  standard, level, or review progress; browse the full 11,111-word corpus.
- **Practice:** ten-question multiple-choice quizzes for either HSK standard or
  both lists, with level filters and questions in both language directions.
- **Pronunciation:** browser speech synthesis when supported by the device.
- **Settings:** pinyin visibility, daily new-card limit, accessible status
  symbols, and JSON progress backup/restore.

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
