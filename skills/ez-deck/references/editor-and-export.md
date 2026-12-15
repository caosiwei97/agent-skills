# Visual Editor, Playback Controls, Offline Packaging & Video Export

Table of Contents:
1. Initializing Visual Scaffolds (`init-deck.mjs`)
2. Playback Speed, Pause & Reading-Aware HTML Auto-Play
3. Built-In Visual Editor (`E` Key)
4. Offline Bundling (`make-offline.mjs`)
5. One-Command Environment Setup (`setup-env.mjs`) & Automated Browser QA (`audit-deck.mjs`)
6. Narrated Audio-Driven Video Recording (`record-deck-video.mjs`)

---

## 1. Initializing Visual Scaffolds (`init-deck.mjs`)

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html \
  --style editorial|mechanism|keynote \
  [--theme default|noir|ink|mint|swiss|slate] \
  [--subtitles on|off] \
  [--speed 0.5..2] \
  [--pace slow|normal|fast] \
  [--chrome full|minimal|none] \
  [--offline] \
  [--force]
```

- `--style`: Loads the clean 2-slide visual surface + runtime scaffold in `assets/templates/<style>.html` (defaults to hand-drawn `editorial`).
- `--theme`: Applies a decoupled color palette skin (`default`, `noir`, `ink`, `mint`, `swiss`, `slate`) on top of any layout scaffold and syncs all built-in SVG primitives + `h.palette`. Supports runtime `?theme=<name>` and `window.__API__.setTheme('<name>')`.
- `--subtitles`: Overrides default (`off` across all styles).
- `--speed`, `--pace`, `--chrome`: Writes initial animation speed (`0.25–3`, default `1`), reading cadence (`slow` / `normal` / `fast`), and frame chrome (`full` / `minimal` / `none`, use `none` for clean full-bleed commercial ads) into `window.__DECK_CONFIG__`.
- Omit `--offline` during authoring so the draft HTML stays compact (**~22–25 KB / ~335–380 lines**), referencing the shared `assets/vendor/deck-runtime.js` locally; run `make-offline.mjs` right before final delivery to inline `rough.js`, `gsap.min.js`, and `deck-runtime.js` into a single standalone file.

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
  1. Persists `{ style, theme, subtitles, speed, pace, chrome }` into `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`, speaker notes into `data-note`, and optional `qaData` into `/*QA_DATA_START*/ ... /*QA_DATA_END*/` (only when present).
  2. Clones `documentElement`, strips `.is-editing`, `.is-paused`, `contenteditable`, `.r-card-svg` overlays, and only clears dynamic stage SVGs (`data-dyn-svg="1"`) & title rules (`.ed-wave-svg`, `.s-rule-svg`) — **hand-written static inline `<svg id="...">` graphics are preserved intact**.
  3. Uses callback-based `String.prototype.replace(pat, () => replacement)` so `$` sequences in copy or vendor JS never corrupt output.

**Core runtime contract to preserve when customizing slides**:
- Shared runtime lives in `assets/vendor/deck-runtime.js` (loaded via `<script data-vendor="deck-runtime">` and inlined by `make-offline.mjs`). Author content inside `<!-- SLIDES_START --> ... <!-- SLIDES_END -->` and `/*SLIDE_ANIMATIONS_START*/ ... /*SLIDE_ANIMATIONS_END*/`.
- Keep `#deckRoot`, `#stageCanvas`, `#editBar`, `#tocGrid`, `#tocMask`, `#notesTxt`, `#subCapsule`, `/*DECK_CONFIG_START*/ ... /*DECK_CONFIG_END*/`, and `window.__EZ_DECK_BOOT__()`. (`/*QA_DATA_START*/` is **optional** — omit freely when no Q&A slide exists.)
- `window.__API__` is automatically registered by `deck-runtime.js` (`enterSlide`, `nextStep`, `prevStep`, `revealRestOfSlide`, `finishAnimations`, `setSubtitles`, `setSubtitleDirect`, `setSpeed`, `getSpeed`, `cycleSpeed`, `setPaused`, `togglePause`, `setAutoPlay`, `toggleAutoPlay`, `setPace`, `setChrome`, `setTheme`, `getTheme`, `getPalette`, `getActiveAnimationRemainingMs`, `getInteractiveItems`, `selectInteractiveItem`, `getReadingMetrics`, `getNarrationText`, `showQa`, `toggleEditMode`, `exportEditedHtml`, `enterFullscreen`, `exitFullscreen`, `toggleFullscreen`, `isFullscreen`, and `getState`).

---

## 4. Offline Bundling (`make-offline.mjs`)

Inlines local `assets/vendor/rough.js`, `assets/vendor/gsap.min.js`, and `assets/vendor/deck-runtime.js` into any deck HTML for zero-network single-file playback:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
```

---

## 5. One-Command Environment Setup (`setup-env.mjs`) & Automated Browser QA (`audit-deck.mjs`)

Browser QA and video export require Playwright + Chromium (plus `ffmpeg` and `edge-tts` for narrated video). Check availability first in 1 second, and install any missing dependency cleanly into `~/.cache/ez-deck-runtime` (zero pollution to the user's project `package.json` or system Python via isolated `pyvenv`):

```bash
# 1. Inspect environment (returns readyForQa, missingQaDeps, readyForVideo, missingVideoDeps)
node <skill>/scripts/record-deck-video.mjs --check-env

# 2. For HTML delivery only (fast — skips Python ffmpeg/edge-tts):
node <skill>/scripts/setup-env.mjs --only playwright,chromium

# 3. For narrated video delivery (installs full QA + media toolchain into ~/.cache/ez-deck-runtime):
node <skill>/scripts/setup-env.mjs --dry-run
node <skill>/scripts/setup-env.mjs [--only playwright,chromium,ffmpeg,tts] [--dir /custom/cache]
```

Once Playwright is ready, `audit-deck.mjs` validates every slide **step-by-step (`1..maxStep`)** in headless Chromium at `1280×720` with injected dark-host CSS variables (`--foreground: #ffffff; --background: #141414;`), supports both light and dark (`noir`) decks cleanly, detects cross-step spoilers/blank beats (`stepLeakIssues`), mid-transition flash-wipes (`stepFlashWarnings`), detached `gsap.to/fromTo` outside `tl` (`detachedGsapWarnings`), invisible `opacity: 0` groups (`deadGroupWarnings`), tiny text `< 11.2px` (`tinyFontWarnings`), static slides (`staticSlideWarnings`), slide/toolbar button contrast, low-contrast text (`< 3.0:1`), Cover `<h1>` (`coverIssues`), SVG text overlaps, SVG-DOM overlaps (`svgDomOverlaps`), stroked `<path>`/`<line>`/`<polyline>` route-over-text collisions (`svgPathTextCollisions`), solid dot/flag-over-text collisions (`svgShapeTextCollisions`), SVG/`viewBox` clipping, and compact 2-line subtitle-lane (`bottom: 40–84px`) + `.s-foot` collisions (`subtitleCollisions`, tested even when subtitles default OFF), verifies true `1920×1080` fullscreen fill & toolbar contrast (`fullscreenOk`), `390×844` mobile layout & drawer (`mobileOk`), playback controls (`controlsOk`) & `E`-key editor (`editorOk`), writes the complete report to `<out-dir>/audit-report.json`, emits a compact `<2 KB` stdout summary (pass `--verbose` for full stdout), and automatically renders **2×2 contact sheets (`sheet-01.png`, `sheet-02.png`...)** so agents can inspect an entire deck in 2–4 reads:

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html \
  --out-dir /path/to/frames \
  [--all-steps] \
  [--no-sheet] \
  [--theme noir|ink|mint|swiss|slate] \
  [--report /path/to/audit.json] \
  [--verbose] \
  [--playwright-from /path/to/package.json] \
  [--offline]
```

Exits `0` only when `pass: true` (`errors: 0`, `has100vh: false`, `overflowPages: []`, `hiddenPages: []`, `whiteButtonIssues: []`, `lowContrastIssues: []`, `coverIssues: []`, `stepLeakIssues: []`, `svgOk: true`, `controlsOk: true`, `fullscreenOk: true`, `mobileOk: true`, `editorOk: true`).

---

## 6. Narrated Audio-Driven Video Recording (`record-deck-video.mjs`)

Default delivery is standalone offline HTML (`--output html`). Run a 1-second `--check-env` first in unfamiliar sandboxes to inspect Playwright, browser cache, `ffmpeg` (auto-detects `imageio-ffmpeg` fallback), and `edge-tts` availability — and use `--dump-narration-only <out.json>` to preview extracted scripts in 2 seconds without triggering recording:

```bash
# 1-second environment preflight (no deck needed)
node <skill>/scripts/record-deck-video.mjs --check-env

# 2-second narration script preview (exits immediately without TTS/recording)
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html --dump-narration-only /tmp/narration.json

# Record 1080p narrated MP4 (or .webm)
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/output.mp4 \
  [--resolution 1080p|720p] \
  [--fps 25|30] \
  [--capture-mode auto|cdp-png|record-video] \
  [--chrome full|minimal|none] \
  [--theme default|noir|ink|mint|swiss|slate] \
  [--tts auto|edge|openai|macos|none] \
  [--voice yunxi|xiaoxiao|yunjian|xiaoyi|en-aria|<voice-id>] \
  [--tts-rate +0%] \
  [--bgm auto|minimal|upbeat|ambient|/path/to/music.mp3] \
  [--bgm-volume 0.22] \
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
1. **Pass 1 (Narration scan, silence-trimmed TTS synthesis & clean sentence cues)**: Walks every slide, step, and interactive item to extract spoken script (`data-narration-step-<n>` / `data-narration` > `cueSub` > `data-note` > visible heading/step text) while respecting decoupled written `data-subtitle-step-<n>`. Synthesizes clips in parallel via cross-platform `edge-tts` (fallback OpenAI / macOS `say`), trims dead leading/trailing MP3 silence via `ffmpeg silencedetect` while shifting cue timestamps in lockstep, and splits long cues cleanly without breaking numbers/units (`约 4 MB`, `90 天`, `20B`) or overflowing into awkward 2-line captions.
2. **Pass 2 (1080p lossless PNG frame capture & pipeline-compensated subtitles)**: Defaults to `1920×1080` (`--resolution 1080p`), injects `.is-recording` to hide interactive keyboard hints, captures lossless PNG frames via CDP `Page.startScreencast` directly into `ffmpeg` (auto-dropping `-tune stillimage` under `--pace fast` or `>=30fps` for smooth motion bitrate), applies `-160ms` CDP pipeline lookahead compensation across all cues so burned subtitles match speech tightly, and paces intra-slide / cross-slide pauses crisply per `--pace`. Traps `SIGINT`/`SIGTERM` to guarantee clean browser/`ffmpeg` shutdown with zero orphan processes.
3. **Pass 3 (Lossless video stream-copy muxing, 48 kHz loudness normalization & auto-ducked BGM)**: Stream-copies pre-encoded video (`-c:v copy`), aligns voice clips at exact millisecond timestamps, normalizes speech to `-16 LUFS` at `48 kHz`, supports `--bgm auto|minimal|upbeat|ambient` royalty-free synthesized ambient beds (or any custom audio file) mixed with `sidechaincompress` voice ducking, and optionally exports `.srt`.
4. **Transparent report**: Prints `resolution`, `fps`, `captureMode`, `chrome`, `hasAudio`, `ttsProvider`, `voice`, `ttsRate`, `subtitleMode`, `bgm`, `synthBgmPreset`, `bgmDucking`, `actualDurationSec`, `timeline`, `warnings` (flags rushed `--tts-rate > +20%`), and `errs`.
