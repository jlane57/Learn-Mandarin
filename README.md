# Learn-Mandarin

A free, static Mandarin learning website. It uses plain HTML, CSS, and vanilla
JavaScript modules; there is no build step or runtime dependency.

## Run locally

Open `index.html` in a browser, or serve this directory with a static web server
such as `python -m http.server`.

Run the unit tests with `npm test` (Node.js is required for tests only).

## Vocabulary data

No vocabulary dataset is included yet. Add a verified, appropriately licensed
dataset under `data/` before displaying Mandarin vocabulary; the site does not
invent or guess Chinese content.

## Progress backups

Progress is stored in the browser's local storage. Use Settings to export a
JSON backup or import one. A missing saved record starts with empty defaults;
unreadable or invalid saved data is left untouched.
