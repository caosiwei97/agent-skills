---
name: ez-deck
description: "Create interactive 16:9 hand-drawn motion HTML slide decks (Rough.js + GSAP) defaulting to warm dotted-paper hand-drawn style with subtitles OFF by default, true edge-to-edge fullscreen scaling, full mobile responsiveness (touch swipe, tap navigation, compact drawer bar, non-blocking mobile captions & fullscreen TOC), compact non-overlapping subtitles, 3 visual layouts (editorial default, mechanism, keynote) x 6 themes, cross-domain motion primitives, WYSIWYG editing (E key), automated multi-viewport Playwright QA, and optional 1080p narrated video export. Pairs with ez-explain (--mode deck-brief). Triggers: 'ez-deck', '手绘 PPT', '动效 PPT', '做个动效 PPT', '把文档做成交互幻灯片', '交互原型 PPT', '互动课件', '发布会 PPT', '产品广告视频', 'HTML 演示文稿', '录屏导出 PPT 视频', '配音 PPT 视频', 'handdrawn deck', 'motion slides'."
argument-hint: "[topic/source] [--style editorial|mechanism|keynote] [--theme default|noir|ink|mint|swiss|slate] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles off|on] [--speed 0.5..2] [--pace slow|normal|fast] [--chrome full|minimal|none] [--voice yunxi|xiaoxiao|yunjian] [--bgm auto|minimal|upbeat|ambient|<file>] [--quick]"
metadata:
  category: learning-and-explanation
  version: "2.5.0"
---

# Ez-Deck (Handdrawn Motion Deck)

IRON LAW: Never deliver a text-wall, a wireframe-card summary, a mechanically cloned rigid template (such as forcing an 8-card Q&A ending onto a story/history/video deck), folksy slang distorting engineering nouns, or an unverified HTML deck. Treat `--style` scaffolds strictly as **visual surfaces + shared playback/editor runtime (`assets/vendor/deck-runtime.js`)**, design every layout and closing slide freely around the topic's causal spine, verify every deck in headless 1280×720 Chromium (`audit-deck.mjs`), and record videos with **animation-complete waiting + character-aware reading dwell**.

## Parameters (`$ARGUMENTS`)

Parse optional flags first. Defaults are **hand-drawn style (`--style editorial --theme default`)**, **subtitles OFF (`--subtitles off`)**, and **standalone offline HTML (`--output html`)** — do NOT block users with redundant style/subtitle questionnaires when the topic is clear.

| Flag | Values | Default | Behavior |
|---|---|---|---|
| `--style` | `editorial` \| `mechanism` \| `keynote` | **`editorial`** (hand-drawn default) | Selects the visual surface scaffold in `assets/templates/<style>.html`; switch to `mechanism` / `keynote` only when explicitly requested or clearly suited for a product keynote/ad |
| `--theme` | `default` \| `noir` \| `ink` \| `mint` \| `swiss` \| `slate` | `default` | Decoupled color palette skin (`noir` studio dark, `ink` Xuan-paper oriental, `mint` clean report, `swiss` editorial grid, `slate` executive navy); runtime `?theme=` supported |
| `--audience` | `tech` \| `frontend` \| `non-tech` \| `<custom>` | Infer from context (`tech` under `--quick`) | Controls conceptual depth and whether to insert a prerequisite primer slide |
| `--output` | `html` \| `video` \| `both` | `html` | Default delivers standalone offline HTML only; records narrated `.mp4` (`.webm` also supported) only on `video`/`both` or explicit request |
| `--subtitles` | `off` \| `on` | **`off`** (all styles) | Sets `window.__DECK_CONFIG__.subtitles`; runtime toggle via `C` or `?subtitles=on\|off` (compact stage-scaled bar that auto-reserves bottom space so content is never covered) |
| `--speed` | `0.5`..`2` (`0.25`..`3`) | `1` | Default animation playback speed; runtime adjustable via toolbar, `[` / `]` / `0`, `?speed=`, and video `--speed` |
| `--pace` | `slow` \| `normal` \| `fast` | `normal` | Reading dwell, pause cadence & TTS rate (`fast` uses crisp ad pauses and disables still-image tuning) |
| `--chrome` | `full` \| `minimal` \| `none` | `full` | Slide chrome framing (`none` hides progress bar & footer for clean full-bleed commercial ad shorts) |
| `--voice` | `yunxi` \| `xiaoxiao` \| `yunjian` \| `<id>` | `yunxi` (`zh-CN-YunxiNeural`) | Voice preset for narrated video export (`--tts auto\|edge\|openai\|macos\|none`) |
| `--bgm` | `auto` \| `minimal` \| `upbeat` \| `ambient` \| `<file>` | none | Royalty-free synthesized ambient bed (`auto` picks `upbeat` on `--pace fast`) or custom audio with voice ducking |
| `--quick` | boolean flag | `false` | Skips intake card & outline gate; infers defaults and builds autonomously |

## Workflow Checklist

```
Handdrawn Motion Deck Progress:

- [ ] Step 1: Fact-Check, Audience Calibration & Freeform Storyboard ⛔ BLOCKING
  - [ ] 1.1 Default to `--style editorial --theme default --subtitles off --output html` and infer `--audience` from context; ask ONE compact intake card ONLY if topic/audience/video intent is genuinely ambiguous (always skip under `--quick`)
  - [ ] 1.2 Verify real facts/code/docs/history/numbers (tag simulated values as `示意`)
  - [ ] 1.3 Load `references/layout-patterns.md`; plan single-spine Storyboard + topic-fit closing slide
- [ ] Step 2: Environment Preflight / Minimal Setup & Initialize Compact Visual Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/record-deck-video.mjs --check-env` once; for HTML output check `readyForQa` ONLY (if false, run `node <skill>/scripts/setup-env.mjs --only playwright,chromium`); install full `setup-env.mjs` ONLY when `--output video|both` and `readyForVideo: false` — NEVER silently skip browser QA
  - [ ] 2.2 Run `node <skill>/scripts/init-deck.mjs <output.html> --style editorial [--theme <theme>] [--subtitles off|on] [--speed <rate>] [--pace <pace>] [--chrome full|minimal|none]`
- [ ] Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING
  - [ ] 2.5.1 Load `references/copy-and-review.md` and audit planned copy, dates, arithmetic & arrow directions BEFORE writing HTML
- [ ] Step 3: Author Freeform Slides & Physical Motion
  - [ ] 3.1 Load `references/design-and-motion.md` (Helper Cheat Sheet) & `references/styles-catalog.md` (safe contrast palette table) — no need to inspect `deck-runtime.js` or `audit-deck.mjs`; edit ONLY `<!-- SLIDES_START -->` and `/*SLIDE_ANIMATIONS_START*/`
  - [ ] 3.2 Use native SVG `[data-step]`/`[data-step-only]`, `revealOnce`/`stepSwap`, scoped `.svg-halo`, and cross-domain primitives; preserve zero `100vh`, flexible `.s-body` SVG height (`max-height: 100%`), & dark-host contrast
- [ ] Step 4: Step-by-Step Browser QA (Desktop + Fullscreen + Mobile) & Contact-Sheet Generation ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir> [--all-steps]` (stdout emits compact summary <2KB; full JSON saved to `<frames-dir>/audit-report.json`; 2×2 `sheet-*.png` auto-generated)
  - [ ] 4.2 Confirm `pass: true` (0 errors, 0 overflow, 0 hidden steps, `fullscreenOk: true`, `mobileOk: true`, 0 `stepLeakIssues`, 0 `svgShapeTextCollisions`, 0 `svgPathTextCollisions`, 0 `subtitleCollisions`, 0 `detachedGsapWarnings`)
- [ ] Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect generated 2×2 `sheet-01.png`, `sheet-02.png`... contact sheets FIRST — **load at most 2 images per turn** (prevents multimodal context bloat and model-gateway timeouts); open individual `pXX.png` only where an issue appears (also ≤2 images per turn)
  - [ ] 5.2 Audit against `references/copy-and-review.md` P0/P1 rubric and close every defect
- [ ] Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED
  - [ ] 6.1 Run `node <skill>/scripts/make-offline.mjs <output.html>` (inlines Rough.js, GSAP & `deck-runtime.js`) and re-verify via `audit-deck.mjs --offline`
  - [ ] 6.2 ONLY if `--output video|both` or explicitly requested, run `record-deck-video.mjs`
- [ ] Step 7: Deliver
  - [ ] 7.1 Deliver offline HTML path (plus `.mp4`/`.webm` & timing summary if generated), QA result, and shortcuts
```

## Step 1: Fact-Check, Audience Calibration & Freeform Storyboard ⛔ BLOCKING

1. **Smart Defaults (No Redundant Questionnaires)**:
   - Default directly to **hand-drawn style (`--style editorial --theme default`)**, **subtitles OFF (`--subtitles off`)**, and **offline HTML (`--output html`)**.
   - Infer `--audience` (`tech` / `frontend` / `non-tech`) from the user prompt and source material. Only send ONE compact intake card when source material is missing, the user hints at narrated video export without specifying options, or audience/style intent is genuinely ambiguous.
   - Optional alternative styles (use only when explicitly requested or clearly matching the brief):
     - `editorial` (**Default · 手绘暖纸风**) — 24px warm dotted sketch paper + Rough.js strokes & wavy underlines + ≥55% breathing room (suits tutorials, history, science, architecture explainers, and storytelling).
     - `mechanism` — dual-glow engineering comparison surface (steel-blue vs ochre; suits side-by-side architecture comparisons).
     - `keynote` — crisp ceramic-white launch stage (cobalt blue + coral orange + app windows & kinetic stats; commercial ads pair with `--chrome none --pace fast --bgm auto`).
     - Optional `--theme` skins: `default`, `noir`, `ink`, `mint`, `swiss`, `slate`.
2. **Audience Calibration**:
   - `tech`: Skip basic primers; state topic coordinate in 1 line and go straight to mechanisms.
   - `frontend` / `non-tech` / custom: Ground topic context and insert 1 compact Prerequisite slide (3–4 terms); never cite an undefined external system/name mid-deck.
3. **Single Causal Spine & Freeform Closing**:
   - Load [references/layout-patterns.md](references/layout-patterns.md). Verify each slide answers the question raised by the previous slide, and define each slide's **(a) Concrete Visual Object**, **(b) Observable Motion**, and **(c) 3-Second Takeaway**.
   - Pick a topic-fit closing pattern (Panoramic Recap Map/Timeline, Cheat Sheet, 3-Takeaway Reflection, Action/Reading List, Stepwise Deep-Dive, or optional Q&A). **When `--output` includes `video`/`both`, avoid hiding key takeaways inside click-to-switch Q&A tabs unless explicitly requested.**

## Step 2: Environment Preflight / Minimal Setup & Initialize Visual Scaffold

Run one 1-second check first instead of ad-hoc probing (`env-detect.mjs` reports `readyForQa`, `missingQaDeps`, `readyForVideo`, `missingVideoDeps`, and exact setup commands):

```bash
node <skill>/scripts/record-deck-video.mjs --check-env
# HTML output needs ONLY Playwright + Chromium (skip ffmpeg/edge-tts when readyForQa is true!):
node <skill>/scripts/setup-env.mjs --only playwright,chromium
# Video export (--output video|both) installs missing ffmpeg/edge-tts too:
node <skill>/scripts/setup-env.mjs
# Initialize hand-drawn default scaffold (subtitles OFF by default):
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial [--theme default|noir|ink|mint|swiss|slate] [--subtitles off|on] [--speed 1] [--pace normal] [--chrome full|minimal|none]
```

Never silently skip Playwright QA when `readyForQa: false`; either run `setup-env.mjs --only playwright,chromium` or explicitly disclose unverified status if completely offline/restricted. Consult only the chosen preset/theme section in [references/styles-catalog.md](references/styles-catalog.md) when you need token details.

## Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING

Load [references/copy-and-review.md](references/copy-and-review.md) and audit planned titles, labels, subtitles, and closing copy BEFORE writing HTML:
- **Technical topics**: Keep canonical engineering nouns (`Executor Session`, `Outbox`, `Budget Guard`, etc.), ban folksy slang (`临时工`, `拉电闸`, etc.), and bridge `frontend` readers with 2–3 line isomorphic JS/TS snippets + exact constraint delta.
- **All topics**: Strip corporate/AI buzzwords (`底座`, `抓手`, `赋能`, etc.) and `"不是……而是……"` flips; verify every date, figure, and source citation.

## Step 3: Author Freeform Slides & Physical Motion

Load [references/design-and-motion.md](references/design-and-motion.md). Focus edits cleanly inside the two marked regions:
- `<!-- SLIDES_START --> ... <!-- SLIDES_END -->`: Author freeform `<section class="slide" data-slide-id="...">` markup. Static hand-written inline `<svg id="...">` elements are automatically preserved across navigation and `E`-key export (only initially empty or `data-dynamic-svg` SVGs are cleared on replay).
- `/*SLIDE_ANIMATIONS_START*/ ... /*SLIDE_ANIMATIONS_END*/`: Register animations by `data-slide-id` in `window.SLIDE_ANIMATIONS[slideId](slide, step, tl, h)` using the one-page cheat sheet in `references/design-and-motion.md` (covering idempotent step helpers, maps, tech queues/packet flows, product UI/notifications, news timelines/charts, and ad hero stats/device frames). **Never call bare `gsap.to/fromTo/timeline` outside `tl`**, and apply `.svg-halo` ONLY to labels crossing map strokes (never on white cards or dark blocks).
- **Optional hooks**: Q&A (`#qaGrid` + `/*QA_DATA_START*/`) is strictly optional; custom tabs use `data-deck-item="0..N"` + `data-deck-item-panel`; visual-heavy slides can set `data-dwell="6500"`; decouple spoken voiceover (`data-narration-step-<n>`) from clean written subtitles (`data-subtitle-step-<n>`) so TTS pronunciation hacks (`二零二五年`) never leak onto screen. Keep strict **one-beat-one-meaning parity** (Step `k` reveals ONLY what Step `k` narrates).
- **Guardrails**: Zero CSS `100vh`, explicit dark button ink, readable contrast (`>= 3:1`), body/diagram fonts `>= 12px` (map labels `>= 14px`), `min-width: 0; overflow-wrap: anywhere;`, dedicated Cover `<h1>` on Slide 1, wrap shortcut hints in `<span class="hint-interactive">` (auto-hidden in video), keep `.s-foot` at the bottom, and size main stage `<svg>` flexibly (`height: 100%; max-height: ...`, or `flex: 1 1 0; min-height: 0; width: 100%;` when paired with a bottom takeaway bar) so toggling subtitles ON (`C` key, compact `13px` bar at `bottom: 40–84px`) smoothly reserves `48px` inside `.s-body` without overlapping content, and preserve `window.__DECK_CONFIG__` + `window.__EZ_DECK_BOOT__()`. *(Load [references/editor-and-export.md](references/editor-and-export.md) only if troubleshooting editor export or advanced recording flags.)*

## Step 4: Step-by-Step Browser QA & Contact-Sheet Generation ⚠️ REQUIRED

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --out-dir /path/to/frames --all-steps
```

`audit-deck.mjs` emits a compact stdout summary (< 2 KB so stdout is never truncated; full JSON is saved automatically to `<out-dir>/audit-report.json`; pass `--verbose` for full stdout) and automatically builds 2×2 contact sheets (`<out-dir>/sheet-01.png`, `sheet-02.png`...). Must exit `0` (`pass: true`, `svgOk: true`, `controlsOk: true`, `fullscreenOk: true`, `mobileOk: true`, `editorOk: true`, empty `blockers`). Also clear any `warnings.detachedGsapWarnings`, `warnings.deadGroupWarnings`, `warnings.stepFlashWarnings`, or `warnings.tinyFontWarnings` before proceeding.

## Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED

1. Open the generated 2×2 contact sheets (`sheet-01.png`, `sheet-02.png`...) FIRST to inspect the entire deck cleanly — **read at most 2 images per turn** (sending 4–8 high-res PNGs in parallel easily triggers multimodal gateway timeouts and bloats context). Open individual `pXX.png` frames only to zoom into suspected defects, also batched at **≤2 images per turn**.
2. Re-check copy and structure against [references/copy-and-review.md](references/copy-and-review.md) P0/P1 rubric (including anti-rigid-template compliance) and fix every defect.

## Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED

Inline local `rough.js`, `gsap.min.js`, and `deck-runtime.js` into a zero-dependency offline HTML and re-verify:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --offline
```

**Only when `--output video|both` or explicitly requested**, preview extracted narration in 2 seconds with `--dump-narration-only [out.json]` if needed, then record crisp **1920×1080 (1080p)** narrated `.mp4` (H.264+AAC) or `.webm` (VP8+Opus):

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/deck.mp4 \
  --resolution 1080p --tts auto --voice yunxi --subtitles on --speed 1 --pace normal --qa-mode all \
  [--chrome full|minimal|none] [--theme default|noir|ink|mint|swiss|slate] [--bgm auto|minimal|upbeat|ambient|/path/to/bgm.mp3]
```

The recorder runs a 3-pass lossless CDP-PNG + silence-trimmed TTS + `-16 LUFS / 48 kHz` audio-driven pipeline (with `-160ms` subtitle lookahead, `.is-recording` shortcut hiding, `--bgm auto` voice ducking, and `SIGINT`/`SIGTERM` cleanup; see `references/editor-and-export.md` for full flags and details).

## Anti-Patterns (Strictly Forbidden)

- **Rigid template cloning**: Forcing an 8-card Q&A ending onto a history/science/narrative deck, or cloning fixed starter slots instead of designing around the story.
- **Burying video conclusions in hidden tabs**: Putting the core summary of a video deck inside click-to-switch panels instead of a linear readable closing slide.
- **Dumbing down engineering architecture with folksy slang** or wrapping static bullet summaries in `.r-card` borders with plain fade-in.
- **Defaulting subtitles ON or rigid-height SVG overlap**: Leave `--subtitles off` by default unless explicitly requested (or recording narrated video), and never hardcode fixed pixel SVG heights alongside bottom takeaway boxes inside `.s-body` (use `flex: 1 1 0; min-height: 0;`).
- **Cyber-neon dark slop, uninspected delivery, dark-host white buttons, Grid blowout, or CSS `100vh`**.

## Pre-Delivery Checklist

- [ ] Audience, visual surface, closing pattern, and output options aligned with user intent.
- [ ] Layouts & closing slide crafted for the topic (zero mechanical 8-card Q&A filler).
- [ ] Pre-generation copy & fidelity gate passed (facts verified, zero AI buzzwords, technical nouns preserved).
- [ ] `audit-deck.mjs --offline` exits 0 (`pass: true`, `offlineInlined: true`, `svgOk: true`, `fullscreenOk: true`, `mobileOk: true`, `lowContrastIssues: []`, `coverIssues: []`, `controlsOk: true`, `editorOk: true`).
- [ ] Rendered PNG screenshots visually inspected; zero clipping, overlap, or misaligned trajectories.
- [ ] If video was exported, `actualDurationSec` and `timeline` confirm unhurried reading pace and full interactive traversal.
- [ ] Final reply gives exact offline HTML path (plus `.mp4`/`.webm` & duration if generated), QA summary, and controls (Click/Swipe left-right to navigate, `Space/→` next, `←` prev, `P` pause, `[` / `]` speed, `0` 1x, `A` auto-play, `R` replay, `C` subtitles (OFF by default), `G` TOC, `N` notes, `E` edit/export, `F` fullscreen).
