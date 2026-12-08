# Visual Editor, Offline Packaging & Video Export

Table of Contents:
1. Initializing Decks by Style (`init-deck.mjs`)
2. Built-In Visual Editor (`E` Key)
3. Offline Bundling (`make-offline.mjs`)
4. Automated Browser QA (`audit-deck.mjs`)
5. Optional Subtitles & Video Recording (`record-deck-video.mjs`)

---

## 1. Initializing Decks by Style (`init-deck.mjs`)

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html \
  --style editorial|mechanism|keynote \
  [--subtitles on|off] \
  [--offline] \
  [--force]
```

- `--style`: Loads `assets/templates/<style>.html` (defaults to `editorial`).
- `--subtitles`: Overrides preset default (`editorial`: `on`; `mechanism` and `keynote`: `off`), syncing `window.__DECK_CONFIG__`, `#deckRoot` classes, and toolbar button text.
- Omit `--offline` during editing so the file remains compact (~22–28 KB); bundle offline right before final delivery with `make-offline.mjs`.

---

## 2. Built-In Visual Editor (`E` Key)

Every template (`editorial`, `mechanism`, `keynote`) ships with a zero-intrusion WYSIWYG editor:

- **Enter / Exit**: Press `E` (or click `✎ 编辑 (E)`). Press `Esc` or `E` outside an active input to exit.
- **Direct text editing**: Entering edit mode automatically finishes animations / reveals all steps on the current slide and enables `contenteditable` on headings, cards, subtitles (`#subCapsule`), footers, Q&A text, and speaker notes (`#notesTxt`). Slide hotkeys pause while typing.
- **Image replacement (screenshots/mockups)**: Click a stage or card slot (`.s-body` in `editorial`; `.ba-body, .r-card` in `mechanism`/`keynote`) to select it, then:
  - Click `🖼 贴图替换` to pick a local PNG/JPG/WebP, OR
  - Drag and drop an image directly onto the slot, OR
  - Press `Cmd+V` / `Ctrl+V` to paste a clipboard screenshot.
  Images embed as base64 data URLs with an in-place restore button while editing.
- **Clean offline HTML export**: Click `💾 保存新 HTML` (or `Cmd+S` / `Ctrl+S` in edit mode). The exporter:
  1. Syncs Q&A edits into `/*QA_DATA_START*/ ... /*QA_DATA_END*/`, speaker notes into `data-note`, and `{ style, subtitles }` into `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`.
  2. Clones `documentElement`, strips `.is-editing`, `contenteditable`, `.r-card-svg` overlays, and dynamic SVG children so animations replay cleanly on reopen.
  3. Uses callback-based `String.prototype.replace(pat, () => replacement)` so `$` sequences in Q&A copy or vendor JS never corrupt output.
  4. **Verification tip**: Always verify `contenteditable` cleanup via DOM query (`document.querySelectorAll('[contenteditable]').length === 0`) rather than raw `grep`, because `<style>` intentionally keeps `.deck-root.is-editing [contenteditable="true"]`.

**Runtime contract to preserve when customizing slides**:
- Keep `#deckRoot`, `#stageCanvas`, `#editBar`, `#tocGrid`, `#tocMask`, `#notesTxt`, `#subCapsule`, `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`, and `/*QA_DATA_START*/ ... /*QA_DATA_END*/`.
- Keep `window.__API__` exposing `enterSlide`, `nextStep`, `prevStep`, `revealRestOfSlide`, `finishAnimations`, `setSubtitles`, `showQa`, `toggleEditMode`, `exportEditedHtml`, and `getState`.

---

## 3. Offline Bundling (`make-offline.mjs`)

Inlines `assets/vendor/rough.js` and `assets/vendor/gsap.min.js` into any deck HTML for zero-network playback:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
```

---

## 4. Automated Browser QA (`audit-deck.mjs`)

Validates every slide in headless Chromium at `1280×720` with injected dark-host CSS variables (`--foreground: #ffffff; --background: #141414;`), flushes timelines via `finishAnimations()`, tests `E` key editor open/export/close (`editorOk`), and captures final-state PNGs:

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html \
  --out-dir /path/to/frames \
  [--playwright-from /path/to/package.json] \
  [--offline]
```

Exits `0` only when `pass: true` (`errors: 0`, `has100vh: false`, `overflowPages: []`, `hiddenPages: []`, `whiteButtonIssues: []`, `editorOk: true`).

---

## 5. Optional Subtitles & Video Recording (`record-deck-video.mjs`)

Default delivery is standalone offline HTML (`--output html`). Run video recording only when `--output video|both` or explicitly requested:

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/output.webm \
  [--subtitles on|off] \
  [--auto-wait 3400] \
  [--step-wait 2400] \
  [--playwright-from /path/to/package.json]
```

Hides outer toolbars, locks `.stage-frame` to `1280×720`, steps through every slide and Q&A interaction via `window.__API__`, and writes a ready-to-share `.webm` recording.
