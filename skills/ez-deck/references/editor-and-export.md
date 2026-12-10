# Visual Editor, Playback Controls, Offline Packaging & Video Export

Table of Contents:
1. Initializing Visual Scaffolds (`init-deck.mjs`)
2. Playback Speed, Pause & Reading-Aware HTML Auto-Play
3. Built-In Visual Editor (`E` Key)
4. Offline Bundling (`make-offline.mjs`)
5. Automated Browser QA (`audit-deck.mjs`)
6. Smart Reading-Paced Video Recording (`record-deck-video.mjs`)

---

## 1. Initializing Visual Scaffolds (`init-deck.mjs`)

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html \
  --style editorial|mechanism|keynote \
  [--subtitles on|off] \
  [--speed 0.5..2] \
  [--pace slow|normal|fast] \
  [--offline] \
  [--force]
```

- `--style`: Loads the clean 2-slide visual surface + runtime scaffold in `assets/templates/<style>.html` (defaults to `editorial`).
- `--subtitles`: Overrides preset default (`editorial`: `on`; `mechanism` and `keynote`: `off`).
- `--speed` & `--pace`: Writes initial animation speed (`0.25–3`, default `1`) and reading cadence (`slow` / `normal` / `fast`, default `normal`) into `window.__DECK_CONFIG__`.
- Omit `--offline` during authoring so the draft HTML stays compact (**~19–24 KB / ~310–360 lines**), referencing the shared `assets/vendor/deck-runtime.js` locally; run `make-offline.mjs` right before final delivery to inline `rough.js`, `gsap.min.js`, and `deck-runtime.js` into a single standalone file.

---

## 2. Playback Speed, Pause & Reading-Aware HTML Auto-Play

Every visual scaffold ships with unified runtime playback controls:

- **Animation Speed (`[`, `]`, `0`, or `速度 1x` button)**:
  - Cycles through `0.5x / 0.75x / 1x / 1.25x / 1.5x / 2x` (or accepts any `?speed=<num>` in `0.25–3`).
  - Scales all GSAP timelines created via `makeTl()`, CSS transitions via `--anim-speed`, and terminal spinners simultaneously.
- **Pause / Resume (`P` key or `⏸ 暂停 (P)`)**:
  - Pauses/resumes running GSAP timelines, spinners, and active auto-play countdowns. Navigating to another step/slide automatically resumes playback.
- **HTML Auto-Play (`A` key, `▶ 自动 (A)`, or `?autoplay=1`)**:
  - Uses the exact same pacing algorithm as `record-deck-video.mjs`: waits for all active GSAP animations to finish, computes reading dwell from visible text + active subtitle length (respecting `data-dwell` overrides), traverses every interactive item (`[data-deck-item]` or `#qaGrid .qa-btn`) with per-answer reading dwell, and stops cleanly on manual navigation or at the final slide.

---

## 3. Built-In Visual Editor (`E` Key)

- **Enter / Exit**: Press `E` (or click `✎ 编辑 (E)`). Press `Esc` or `E` outside an active input to exit.
- **Direct text editing**: Entering edit mode stops auto-play, flushes animations, reveals all steps on the current slide, and enables `contenteditable` on leaf headings, paragraphs, list items, quotes, cards, subtitles (`#subCapsule`), footers, optional Q&A fields, and speaker notes (`#notesTxt`).
- **Image replacement**: Click a stage/card slot (`.s-body` in `editorial`; `.ba-body, .r-card, .s-body` in `mechanism`/`keynote`), then pick a file (`🖼 贴图替换`), drag-and-drop, or paste (`Cmd+V` / `Ctrl+V`) a screenshot.
- **Clean offline HTML export**: Click `💾 保存新 HTML` (or `Cmd+S` / `Ctrl+S` in edit mode). The exporter:
  1. Persists `{ style, subtitles, speed, pace }` into `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`, speaker notes into `data-note`, and optional `qaData` into `/*QA_DATA_START*/ ... /*QA_DATA_END*/` (only when present).
  2. Clones `documentElement`, strips `.is-editing`, `.is-paused`, `contenteditable`, `.r-card-svg` overlays, and only clears dynamic stage SVGs (`data-dyn-svg="1"`) & title rules (`.ed-wave-svg`, `.s-rule-svg`) — **hand-written static inline `<svg id="...">` graphics are preserved intact**.
  3. Uses callback-based `String.prototype.replace(pat, () => replacement)` so `$` sequences in copy or vendor JS never corrupt output.

**Core runtime contract to preserve when customizing slides**:
- Shared runtime lives in `assets/vendor/deck-runtime.js` (loaded via `<script data-vendor="deck-runtime">` and inlined by `make-offline.mjs`). Author content inside `<!-- SLIDES_START --> ... <!-- SLIDES_END -->` and `/*SLIDE_ANIMATIONS_START*/ ... /*SLIDE_ANIMATIONS_END*/`.
- Keep `#deckRoot`, `#stageCanvas`, `#editBar`, `#tocGrid`, `#tocMask`, `#notesTxt`, `#subCapsule`, `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`, and `window.__EZ_DECK_BOOT__()`. (`/*QA_DATA_START*/` is **optional** — omit freely when no Q&A slide exists.)
- `window.__API__` is automatically registered by `deck-runtime.js` (`enterSlide`, `nextStep`, `prevStep`, `revealRestOfSlide`, `finishAnimations`, `setSubtitles`, `setSpeed`, `getSpeed`, `cycleSpeed`, `setPaused`, `togglePause`, `setAutoPlay`, `toggleAutoPlay`, `setPace`, `getActiveAnimationRemainingMs`, `getInteractiveItems`, `selectInteractiveItem`, `getReadingMetrics`, `showQa`, `toggleEditMode`, `exportEditedHtml`, and `getState`).

---

## 4. Offline Bundling (`make-offline.mjs`)

Inlines local `assets/vendor/rough.js`, `assets/vendor/gsap.min.js`, and `assets/vendor/deck-runtime.js` into any deck HTML for zero-network single-file playback:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
```

---

## 5. Automated Browser QA (`audit-deck.mjs`)

Validates every slide in headless Chromium at `1280×720` (auto-resolving both `playwright` and `playwright-core` from local `package.json`, `NODE_PATH`, or standard global `node_modules`) with injected dark-host CSS variables (`--foreground: #ffffff; --background: #141414;`), flushes timelines via `finishAnimations()`, checks both slide and toolbar button contrast, detects low-contrast leaf DOM & SVG text (`< 3.0:1`), verifies Slide 1 has a visible cover `<h1>` (`coverIssues`), runs SVG geometric checks (same-slide `<text>` overlaps, cross-layer SVG-text vs HTML-card overlaps `svgDomOverlaps`, stroked routes/peaks crossing text cores `svgPathTextCollisions`, SVG/`viewBox` boundary clipping, and bottom subtitle-lane collisions), audits `data-narration-step-*` range consistency, tests playback controls (`controlsOk`), tests `E` key editor open/export/close (`editorOk`), and captures final-state PNGs:

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html \
  --out-dir /path/to/frames \
  [--playwright-from /path/to/package.json] \
  [--offline]
```

Exits `0` only when `pass: true` (`errors: 0`, `has100vh: false`, `overflowPages: []`, `hiddenPages: []`, `whiteButtonIssues: []`, `lowContrastIssues: []`, `coverIssues: []`, `svgOk: true`, `controlsOk: true`, `editorOk: true`).

---

## 6. Narrated Audio-Driven Video Recording (`record-deck-video.mjs`)

Default delivery is standalone offline HTML (`--output html`). Run video recording when `--output video|both` or explicitly requested — `.mp4` (H.264 + AAC) is recommended for universal playback across macOS Quick Look, WeChat, Feishu, and browsers (`.webm` also supported):

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/output.mp4 \
  [--resolution 1080p|720p] \
  [--fps 25|30] \
  [--capture-mode auto|cdp-png|record-video] \
  [--tts auto|edge|openai|macos|none] \
  [--voice yunxi|xiaoxiao|yunjian|xiaoyi|en-aria|<voice-id>] \
  [--tts-rate +0%] \
  [--bgm /path/to/music.mp3] \
  [--bgm-volume 0.1] \
  [--speed 0.5..2] \
  [--pace slow|normal|fast] \
  [--qa-mode all|skip|<N>] \
  [--subtitles on|off] \
  [--subtitle-mode synced|static|off] \
  [--export-srt /path/to/output.srt] \
  [--narration-file /path/to/script.json] \
  [--dump-narration /path/to/extracted.json] \
  [--playwright-from /path/to/package.json]
```

How 3-pass audio-driven pacing works (backward-compatible with older decks):
1. **Pass 1 (Narration scan, TTS synthesis & sentence timing cues)**: Walks every slide, step, and interactive item to extract spoken script (`data-narration-step-<n>` / `data-narration` > `cueSub` subtitle > `data-note` > visible heading/step text; for Q&A/`[data-deck-item]` reads question + answer). Synthesizes clips in parallel via cross-platform `edge-tts` (`uvx --from edge-tts edge-tts`, free & no API key, macOS/Linux/Windows) while simultaneously capturing millisecond sentence cues via `--write-subtitles` (with punctuation-proportional estimation fallback for `--tts openai` / `macos`).
2. **Pass 2 (1080p lossless PNG frame capture & zero-stall synced subtitles)**: Defaults to `1920×1080` (`--resolution 1080p`, optional `720p`) where the vector stage and subtitles scale proportionally (`1.5×`). Waits for fonts + first paint, then captures lossless PNG frames via CDP `Page.startScreencast` (`--capture-mode auto|cdp-png`) into a single wall-clock-anchored `ffmpeg` encoder (`-crf 16 -preset fast -tune stillimage`), completely eliminating Playwright's double-lossy JPEG→VP8→H.264 blur, Frame 0 blank white frames, and post-close encoder tails (falls back seamlessly to `record-video` if `ffmpeg` is absent). Clears stale subtitles on every slide transition, paces beats with distinct intra-slide vs cross-slide breathing pauses, fades out subtitles cleanly before a tight ending hold (`~1.1s` without BGM / `~1.6s` with BGM), and under default `--subtitle-mode synced` drives a crisp single-line sentence-synced subtitle overlay.
3. **Pass 3 (Lossless video stream-copy muxing, 48 kHz loudness normalization & optional BGM/SRT)**: Under `cdp-png` capture, passes the crisp pre-encoded 1080p video stream straight through with `-c:v copy` (zero re-encoding loss, near-instant mux), aligns every voice clip to its exact recorded millisecond timestamp (`adelay` + `amix normalize=0`), normalizes speech loudness via `loudnorm=I=-16:TP=-1.5:LRA=11` followed by `aresample=48000` (`-ar 48000`), optionally mixes looped BGM at low volume (`--bgm-volume 0.1`) with intro/outro fades, and optionally writes a full-video `.srt` subtitle track (`--export-srt`).
4. **Transparent report**: Prints `resolution`, `fps`, `captureMode`, `hasAudio`, `ttsProvider`, `voice`, `subtitleMode`, `exportedSrt`, `narratedClips`, `actualDurationSec`, and per-slide `timeline`. Requires `ffmpeg` for audio muxing or `.mp4` output (falls back to `ffmpeg -i` duration parsing automatically when standalone `ffprobe` is unavailable, e.g., `imageio-ffmpeg` sandboxes).
