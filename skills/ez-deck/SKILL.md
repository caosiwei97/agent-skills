---
name: ez-deck
description: "Create interactive 16:9 hand-drawn motion HTML slide decks (Rough.js + GSAP) defaulting to warm dotted-paper hand-drawn style with subtitles OFF by default, true edge-to-edge fullscreen scaling, full mobile responsiveness (touch swipe, tap navigation, compact drawer bar, non-blocking mobile captions & fullscreen TOC), compact non-overlapping subtitles, concrete visual carriers with anti-box-with-text QA gates, 3 visual layouts (editorial default, mechanism, keynote) x 6 themes, cross-domain motion primitives, WYSIWYG editing (E key), automated multi-viewport Playwright QA, and optional 1080p narrated video export. Pairs with ez-explain (--mode deck-brief). Triggers: 'ez-deck', '手绘 PPT', '动效 PPT', '做个动效 PPT', '把文档做成交互幻灯片', '交互原型 PPT', '互动课件', '发布会 PPT', '产品广告视频', 'HTML 演示文稿', '录屏导出 PPT 视频', '配音 PPT 视频', 'handdrawn deck', 'motion slides'."
argument-hint: "[topic/source] [--style editorial|mechanism|keynote] [--theme default|noir|ink|mint|swiss|slate] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles off|on] [--speed 0.5..2] [--pace slow|normal|fast] [--chrome full|minimal|none] [--voice yunxi|xiaoxiao|yunjian] [--bgm auto|minimal|upbeat|ambient|<file>] [--quick]"
metadata:
  category: learning-and-explanation
  version: "2.6.0"
---

# Ez-Deck (Handdrawn Motion Deck)

IRON LAW: Never deliver a text-wall, a **box-with-text SVG diagram** (copying prose paragraphs into `roughRect` boxes chained by arrows), consecutive pure HTML card grids, a mechanically cloned rigid template (such as forcing an 8-card Q&A ending onto a story/history/video deck), folksy slang distorting engineering nouns, or an unverified HTML deck. Every mechanism/process deck MUST run **1 concrete Anchor Scenario** (a real request, file, or event) across concrete visual carriers that pass the **Mute-Text Test** (the diagram still communicates its cause-and-effect when explanatory prose is hidden). Treat `--style` scaffolds strictly as **visual surfaces + shared playback/editor runtime (`assets/vendor/deck-runtime.js`)**, verify every deck in headless 1280×720 Chromium (`audit-deck.mjs`), and record videos with **animation-complete waiting + character-aware reading dwell**.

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
  - [ ] 1.3 Load `references/layout-patterns.md`; lock **1 concrete Anchor Scenario** (real request/file/event) + single-spine Storyboard (`≤2` new terms/slide, concrete visual carrier & Mute-Text Test per slide) + topic-fit closing slide
- [ ] Step 2: Environment Preflight / Minimal Setup & Initialize Compact Visual Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/record-deck-video.mjs --check-env` once; for HTML output check `readyForQa` ONLY (if false, run `node <skill>/scripts/setup-env.mjs --only playwright,chromium`); install full `setup-env.mjs` ONLY when `--output video|both` and `readyForVideo: false` — NEVER silently skip browser QA
  - [ ] 2.2 Run `node <skill>/scripts/init-deck.mjs <output.html> --style editorial [--theme <theme>] [--subtitles off|on] [--speed <rate>] [--pace <pace>] [--chrome full|minimal|none]`
- [ ] Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING
  - [ ] 2.5.1 Load `references/copy-and-review.md` and audit planned copy, dates, arithmetic & arrow directions BEFORE writing HTML
- [ ] Step 3: Author Freeform Slides & Physical Motion
  - [ ] 3.1 Load `references/design-and-motion.md` (Helper Cheat Sheet) & `references/styles-catalog.md` (safe contrast palette table) — no need to inspect `deck-runtime.js` or `audit-deck.mjs`; edit ONLY `<!-- SLIDES_START -->` and `/*SLIDE_ANIMATIONS_START*/`
  - [ ] 3.2 Use concrete visual carriers (`drawContextPanel`, `drawPayloadCard`, `drawGateBarrier`, `animatePacketFlow`, charts/queues/maps) instead of bare `roughRect` text boxes; use native SVG `[data-step]`/`[data-step-only]`, `revealOnce`/`stepSwap`, scoped `.svg-halo`; preserve zero `100vh`, flexible `.s-body` SVG height (`max-height: 100%`), & dark-host contrast
- [ ] Step 4: Step-by-Step Browser QA (Desktop + Fullscreen + Mobile) & Contact-Sheet Generation ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir> [--all-steps]` (stdout emits compact summary <2KB; full JSON saved to `<frames-dir>/audit-report.json`; 2×2 `sheet-*.png` auto-generated)
  - [ ] 4.2 Confirm `pass: true` (0 errors, 0 overflow, 0 hidden steps, `fullscreenOk: true`, `mobileOk: true`, 0 `stepLeakIssues`, 0 `svgShapeTextCollisions`, 0 `svgPathTextCollisions`, 0 `subtitleCollisions`, 0 `detachedGsapWarnings`, 0 `boxTextSoupWarnings`, 0 `textCardRatioWarnings`, 0 `jargonMetaphorWarnings`, 0 `internalJargonWarnings`)
- [ ] Step 5: Visual Inspection, Mute-Text & Cold-Reader Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect generated 2×2 `sheet-01.png`, `sheet-02.png`... contact sheets FIRST — **load at most 2 images per turn** (prevents multimodal context bloat and model-gateway timeouts); open individual `pXX.png` only where an issue appears (also ≤2 images per turn)
  - [ ] 5.2 Run BOTH the **Mute-Text Test** (ignoring small text, does the graphic show state change/flow?) AND the **Cold-Reader Test** (pretend you never read this repo's backend source — cut or unpack any unexplained internal code/compressed jargon), then close all P0/P1 defects in `references/copy-and-review.md`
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
   - `tech`: Skip basic primers ONLY when the user is a specialist already inside this codebase/domain; still avoid unexplained internal compressed jargon.
   - `frontend` / `non-tech` / custom — **or whenever the user asks "通俗讲清楚 / 看不懂"**: Ground topic context, insert 1 compact Prerequisite slide, and enforce **strict C-class internal jargon stripping** (cut repo-internal class names, layer numbers, commit hashes, error codes, and 4–8 char compressed phrases from main canvases; keep traceability in `.s-foot` or `data-note` only).
3. **Single Causal Spine, Anchor Scenario & Freeform Closing**:
   - Load [references/layout-patterns.md](references/layout-patterns.md). Before authoring any slide, lock **1 concrete Anchor Scenario** (e.g., `"查订单 #1024"` / `"上传 report.xlsx"` / one concrete campaign or event) that threads through mechanism/evolution slides so abstract architecture becomes observable state transitions.
   - Verify each slide answers the question raised by the previous slide, caps newly introduced unfamiliar terms at **≤ 2 per slide**, and defines **(a) Concrete Visual Carrier** (never `3+` equal-sized text boxes + arrows), **(b) Observable Motion / State Delta**, **(c) Mute-Text Pass** (readable without paragraph captions), and **(d) 3-Second Takeaway**.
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
- **Technical topics (A/B/C Term Triage + Cold-Reader Test)**: Keep **A-class** universal nouns (`HTTP`, `JSON`, `JWT`) and ≤4 explained **B-class** core concepts paired with plain literal verbs (`下线`, `合并`, `跳过`, `不支持`, `优化`, `修复`). **Strip C-class repo-internal jargon** (internal class/layer names, raw commit SHAs / error codes, compressed backend phrases) from main canvases — delete if off-spine (citations go in `.s-foot` / `data-note`), or unpack as plain observable behavior. Ban folksy slang and dramatic non-technical metaphors (canonical list in `references/copy-and-review.md`).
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

`audit-deck.mjs` emits a compact stdout summary (< 2 KB so stdout is never truncated; full JSON is saved automatically to `<out-dir>/audit-report.json`; pass `--verbose` for full stdout) and automatically builds 2×2 contact sheets (`<out-dir>/sheet-01.png`, `sheet-02.png`...). Must exit `0` (`pass: true`, `svgOk: true`, `controlsOk: true`, `fullscreenOk: true`, `mobileOk: true`, `editorOk: true`, empty `blockers`). Also clear any `warnings.detachedGsapWarnings`, `warnings.deadGroupWarnings`, `warnings.stepFlashWarnings`, `warnings.tinyFontWarnings`, `warnings.boxTextSoupWarnings`, `warnings.textCardRatioWarnings`, `warnings.jargonMetaphorWarnings`, or `warnings.internalJargonWarnings` before proceeding.

## Step 5: Visual Inspection, Mute-Text & Cold-Reader Review ⚠️ REQUIRED

1. Open the generated 2×2 contact sheets (`sheet-01.png`, `sheet-02.png`...) FIRST to inspect the entire deck cleanly — **read at most 2 images per turn** (sending 4–8 high-res PNGs in parallel easily triggers multimodal gateway timeouts and bloats context). Open individual `pXX.png` frames only to zoom into suspected defects, also batched at **≤2 images per turn**.
2. Execute three checks on every slide: (a) **Mute-Text Test** — mentally mask body text inside boxes/cards; if a slide collapses into identical rectangles chained by arrows instead of showing concrete carriers, trajectories, or visual contrast, redraw it with real primitives (`drawContextPanel`, `drawPayloadCard`, `drawGateBarrier`, `animatePacketFlow`, charts, etc.); (b) **Cold-Reader Test** — pretend you have never read this project's backend code; strip or unpack every unexplained internal abbreviation, class/layer name, raw hash/error code, or compressed backend phrase on the main stage; (c) re-check copy, density, and structure against [references/copy-and-review.md](references/copy-and-review.md) P0/P1 rubric and fix every defect.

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
- **Box-with-text SVG diagrams & card-grid spam**: Copying markdown paragraphs into `roughRect` banners/boxes chained by arrows (`boxTextSoupWarnings`), or letting consecutive / `>35%` core content slides degrade into pure HTML `.r-card` grids with plain fade-in (`textCardRatioWarnings`).
- **Dumbing down or dramatizing engineering architecture** with folksy slang (`临时工`, `拉电闸`) or dramatic non-technical metaphors (`拆门`, `霸榜`, `止血`; canonical list in `references/copy-and-review.md`): preserve real engineering terms + plain literal verbs, and concretize via an Anchor Scenario + observable state transitions.
- **Defaulting subtitles ON or rigid-height SVG overlap**: Leave `--subtitles off` by default unless explicitly requested (or recording narrated video), and never hardcode fixed pixel SVG heights alongside bottom takeaway boxes inside `.s-body` (use `flex: 1 1 0; min-height: 0;`).
- **Leaking unexplained repo-internal jargon onto main canvases**: Dropping internal layer/class names, raw commit SHAs / error codes, or compressed backend phrases onto slides (`internalJargonWarnings`). Keep traceability in `.s-foot` / `data-note` and express main-stage actions in plain observable behavior.

- **Cyber-neon dark slop, uninspected delivery, dark-host white buttons, Grid blowout, or CSS `100vh`**.

## Pre-Delivery Checklist

- [ ] Audience, visual surface, closing pattern, and output options aligned with user intent.
- [ ] Layouts & closing slide crafted for the topic (zero mechanical 8-card Q&A filler).
- [ ] Pre-generation copy, A/B/C term triage & Cold-Reader Test passed (facts verified, zero AI buzzwords, zero unexplained repo-internal compressed jargon on main stage).
- [ ] Anchor Scenario threads through mechanism/evolution slides; every content slide passes the Mute-Text Test (`boxTextSoupWarnings: []`, `textCardRatioWarnings: []`, `jargonMetaphorWarnings: []`, `internalJargonWarnings: []`).
- [ ] `audit-deck.mjs --offline` exits 0 (`pass: true`, `offlineInlined: true`, `svgOk: true`, `fullscreenOk: true`, `mobileOk: true`, `lowContrastIssues: []`, `coverIssues: []`, `controlsOk: true`, `editorOk: true`).
- [ ] Rendered PNG screenshots visually inspected; zero clipping, overlap, or misaligned trajectories.
- [ ] If video was exported, `actualDurationSec` and `timeline` confirm unhurried reading pace and full interactive traversal.
- [ ] Final reply gives exact offline HTML path (plus `.mp4`/`.webm` & duration if generated), QA summary, and controls (Click/Swipe left-right to navigate, `Space/→` next, `←` prev, `P` pause, `[` / `]` speed, `0` 1x, `A` auto-play, `R` replay, `C` subtitles (OFF by default), `G` TOC, `N` notes, `E` edit/export, `F` fullscreen).
