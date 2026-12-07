# Visual Editor, Offline Packaging & Video Export

Table of Contents:
1. Built-In Visual Editor (`E` Key)
2. Offline Bundling (`make-offline.mjs`)
3. Automated Browser QA (`audit-deck.mjs`)
4. Video Recording (`record-deck-video.mjs`)

---

## 1. Built-In Visual Editor (`E` Key)

Every deck initialized from `assets/starter-deck.html` ships with a zero-intrusion WYSIWYG editor:

- **Enter / Exit**: Press `E` (or click `✎ 编辑 (E)`). Press `Esc` or `E` outside an active input to exit.
- **Direct text editing**: Entering edit mode automatically reveals all steps on the current slide, pauses timelines, and enables `contenteditable` on headings, cards, tables, footers, Q&A panel text, and speaker notes (`#notesTxt`). Keyboard slide navigation is muted while typing.
- **Image replacement (screenshots/mockups)**: Click any `.ba-body` or `.r-card` container in edit mode to select it, then:
  - Click `🖼 贴图替换选中区` to pick a local PNG/JPG/WebP, OR
  - Drag and drop an image file directly onto the card, OR
  - Press `Cmd+V` / `Ctrl+V` to paste a clipboard screenshot.
  Images are embedded as base64 data URLs with a `恢复原内容` button in edit mode.
- **Save as clean offline HTML**: Click `💾 保存为新 HTML` (or `Cmd+S` / `Ctrl+S` in edit mode). The exporter:
  1. Syncs edited Q&A text back into the `/*QA_DATA_START*/ ... /*QA_DATA_END*/` block and notes into `data-note`.
  2. Clones `documentElement` and strips `.is-editing`, `contenteditable`, `.r-card-svg` overlays, and dynamic SVG children so animations replay cleanly from scratch when reopened.
  3. Downloads a standalone edited `.html` file (using callback-based `String.prototype.replace(..., () => ...)` so `$` characters in Q&A text or vendor code never corrupt output).
  4. **Verification tip**: When testing whether `contenteditable` was stripped from an exported HTML, inspect DOM (`document.querySelectorAll('[contenteditable]').length === 0`) rather than raw text `grep`, because `<style>` intentionally keeps `.deck-root.is-editing [contenteditable="true"]` CSS rules.

**Contract to preserve when authoring slides**:
- Keep `#deckRoot`, `#stageCanvas`, `#editBar`, `#tocGrid`, `#tocMask`, `#notesTxt`, and `/*QA_DATA_START*/ ... /*QA_DATA_END*/` intact.
- Keep `window.__API__` exposing `enterSlide`, `nextStep`, `revealRestOfSlide`, `showQa`, `toggleEditMode`, `exportEditedHtml`, and `getState`.

---

## 2. Offline Bundling (`make-offline.mjs`)

Inline `assets/vendor/rough.js` and `assets/vendor/gsap.min.js` into any deck HTML so it works with zero internet access:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
```

Or pass `--offline` directly during `init-deck.mjs`.

---

## 3. Automated Browser QA (`audit-deck.mjs`)

Validates every slide in headless Chromium at `1280×720` while injecting dark-host CSS variables (`--foreground: #ffffff; --background: #141414;`) and testing offline edit round-trip:

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html \
  --out-dir /path/to/frames \
  [--playwright-from /path/to/package.json] \
  [--offline]
```

Outputs a JSON summary (`errors`, `has100vh`, `whiteButtonIssues`, per-slide `sOverflow / bOverflow / hiddenSteps`, `editRoundtrip`) and writes `p01.png` ... `pNN.png` into `--out-dir`. Exits non-zero if any P0 check fails.

---

## 4. Optional Subtitles & Video Recording (`record-deck-video.mjs`)

Subtitles are configurable rather than hardcoded:
- **Deck default**: Set `window.__DECK_CONFIG__ = { subtitles: true | false }` inside `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`.
- **Runtime toggle**: Press `C` or click `字幕 (C)` in the bottom toolbar, or pass `?subtitles=on` / `?subtitles=off` in the URL.
- **Video export**:

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/output.webm \
  [--subtitles on|off] \
  [--auto-wait 3400] \
  [--step-wait 2400] \
  [--playwright-from /path/to/package.json]
```

The script hides `.deck-bar` and `.notes-bar`, locks `.stage-frame` to `1280×720`, advances every slide via `window.__API__`, and saves the recording directly to the target `.webm` path.
