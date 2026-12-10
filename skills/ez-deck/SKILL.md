---
name: ez-deck
description: "Create interactive 16:9 hand-drawn motion HTML slide decks (Rough.js + GSAP) with 3 decoupled visual presets (editorial, mechanism, keynote), freeform layouts, runtime speed/pause/auto-play controls, WYSIWYG editing (E key), Playwright QA, and narrated HD MP4/WebM video export with synced TTS voiceover & optional BGM. Pairs with ez-explain (--mode deck-brief). Use for animated HTML presentations, hand-drawn PPTs, history/science explainers, architecture comparisons, product keynotes, or exporting narrated slide videos. Triggers: 'ez-deck', '手绘 PPT', '动效 PPT', '交互原型 PPT', '发布会 PPT', 'HTML 演示文稿', '技术分享幻灯片', '录屏导出 PPT 视频', '配音 PPT 视频', 'handdrawn deck', 'motion slides', 'interactive keynote'."
argument-hint: "[topic/source] [--style editorial|mechanism|keynote] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--speed 0.5..2] [--pace slow|normal|fast] [--voice yunxi|xiaoxiao|yunjian] [--quick]"
metadata:
  category: learning-and-explanation
  version: "2.3.0"
---

# Ez-Deck (Handdrawn Motion Deck)

IRON LAW: Never deliver a text-wall, a wireframe-card summary, a mechanically cloned rigid template (such as forcing an 8-card Q&A ending onto a story/history/video deck), folksy slang distorting engineering nouns, or an unverified HTML deck. Treat `--style` scaffolds strictly as **visual surfaces + shared playback/editor runtime (`assets/vendor/deck-runtime.js`)**, design every layout and closing slide freely around the topic's causal spine, verify every deck in headless 1280×720 Chromium (`audit-deck.mjs`), and record videos with **animation-complete waiting + character-aware reading dwell**.

## Parameters (`$ARGUMENTS`)

Parse optional flags first. When omitted (and `--quick` is unset), collect missing choices in **one single interactive intake card** during Step 1.

| Flag | Values | Default | Behavior |
|---|---|---|---|
| `--style` | `editorial` \| `mechanism` \| `keynote` | Ask in Step 1 (`editorial` under `--quick`) | Selects the visual surface scaffold in `assets/templates/<style>.html` |
| `--audience` | `tech` \| `frontend` \| `non-tech` \| `<custom>` | Ask in Step 1 (`tech` under `--quick`) | Controls conceptual depth and whether to insert a prerequisite primer slide |
| `--output` | `html` \| `video` \| `both` | `html` | Default delivers standalone offline HTML only; records narrated `.mp4` (`.webm` also supported) only on `video`/`both` or explicit request |
| `--subtitles` | `on` \| `off` | `on` (`editorial`); `off` (`mechanism`/`keynote`) | Sets `window.__DECK_CONFIG__.subtitles`; runtime toggle via `C` or `?subtitles=on\|off` |
| `--speed` | `0.5`..`2` (`0.25`..`3`) | `1` | Default animation playback speed; runtime adjustable via toolbar, `[` / `]` / `0`, `?speed=`, and video `--speed` |
| `--pace` | `slow` \| `normal` \| `fast` | `normal` | Reading dwell & TTS rate cadence for HTML auto-play (`A`) and `record-deck-video.mjs` |
| `--voice` | `yunxi` \| `xiaoxiao` \| `yunjian` \| `<id>` | `yunxi` (`zh-CN-YunxiNeural`) | Voice preset for narrated video export (`--tts auto\|edge\|openai\|macos\|none`; optional `--bgm <audio>`) |
| `--quick` | boolean flag | `false` | Skips intake card & outline gate; infers defaults and builds autonomously |

## Workflow Checklist

```
Handdrawn Motion Deck Progress:

- [ ] Step 1: Single Intake Card, Fact-Check & Freeform Storyboard ⛔ BLOCKING
  - [ ] 1.1 Collect missing choices in ONE intake card; skip if `--quick` or all flags provided
  - [ ] 1.2 Verify real facts/code/docs/history/numbers (tag simulated values as `示意`)
  - [ ] 1.3 Load `references/layout-patterns.md`; plan single-spine Storyboard + topic-fit closing slide; confirm unless `--quick`
- [ ] Step 2: Initialize Compact Visual Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/init-deck.mjs <output.html> --style <style> [--subtitles on|off] [--speed <rate>] [--pace <pace>]`
  - [ ] 2.2 Check the chosen `--style` section in `references/styles-catalog.md` if needed
- [ ] Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING
  - [ ] 2.5.1 Load `references/copy-and-review.md` and audit planned copy BEFORE writing HTML
- [ ] Step 3: Author Freeform Slides & Physical Motion
  - [ ] 3.1 Load `references/design-and-motion.md`; edit ONLY `<!-- SLIDES_START -->` and `/*SLIDE_ANIMATIONS_START*/`
  - [ ] 3.2 Preserve dark-host contrast, zero `100vh`, `window.__DECK_CONFIG__`, and `window.__EZ_DECK_BOOT__()`
- [ ] Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir>`
  - [ ] 4.2 Confirm `pass: true` (0 errors, 0 overflow, 0 hidden steps, 0 `100vh`, dark-ink buttons, `svgOk: true`, `lowContrastIssues: []`, `coverIssues: []`, `controlsOk: true`, `editorOk: true`)
- [ ] Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect rendered PNGs in `<frames-dir>` for clipping, collisions, and visual balance
  - [ ] 5.2 Audit against `references/copy-and-review.md` P0/P1 rubric and close every defect
- [ ] Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED
  - [ ] 6.1 Run `node <skill>/scripts/make-offline.mjs <output.html>` (inlines Rough.js, GSAP & `deck-runtime.js`) and re-verify via `audit-deck.mjs --offline`
  - [ ] 6.2 ONLY if `--output video|both` or explicitly requested, run `record-deck-video.mjs`
- [ ] Step 7: Deliver
  - [ ] 7.1 Deliver offline HTML path (plus `.mp4`/`.webm` & timing summary if generated), QA result, and shortcuts
```

## Step 1: Single Intake Card, Fact-Check & Freeform Storyboard ⛔ BLOCKING

1. **Single Intake Card (unless `--quick` or all flags specified)**: Ask at most **one** compact interactive card covering only missing choices:
   - **Audience (`--audience`)**: `资深技术 / 领域专业 (tech)` | `前端 / 跨界半技术 (frontend)` | `大众科普 / 非技术业务 (non-tech)` | `其他`
   - **Style (`--style` — visual surface only)**:
     - `editorial` — 手账电影风（24px 点阵暖纸 + ≥55% 留白 + 默认字幕；适合历史/科普/教程/故事/视频）
     - `mechanism` — 交互机制对比风（暖纸双角柔光 + 蓝/赭对照体系；适合架构评审、方案横向对照）
     - `keynote` — 宣讲发布风（清爽暖白层级 + 数据/原型积木；适合产品发布、季度汇报）
   - **Output & Subtitles (`--output`, `--subtitles`)**: Default is offline HTML only; ask whether to also export narrated `.mp4` video (and preferred voice/BGM if needed).
2. **Audience Calibration**:
   - `tech`: Skip basic primers; state topic coordinate in 1 line and go straight to mechanisms.
   - `frontend` / `non-tech` / custom: Ground topic context and insert 1 compact Prerequisite slide (3–4 terms); never cite an undefined external system/name mid-deck.
3. **Single Causal Spine & Freeform Closing**:
   - Load [references/layout-patterns.md](references/layout-patterns.md). Verify each slide answers the question raised by the previous slide, and define each slide's **(a) Concrete Visual Object**, **(b) Observable Motion**, and **(c) 3-Second Takeaway**.
   - Pick a topic-fit closing pattern (Panoramic Recap Map/Timeline, Cheat Sheet, 3-Takeaway Reflection, Action/Reading List, Stepwise Deep-Dive, or optional Q&A). **When `--output` includes `video`/`both`, avoid hiding key takeaways inside click-to-switch Q&A tabs unless explicitly requested.**
   - Confirm outline & slide count unless `--quick`.

## Step 2: Initialize Compact Visual Scaffold

Run `init-deck.mjs` (omit `--offline` during authoring so the file stays compact at **~19–24 KB / ~310–360 lines** because shared runtime lives in `assets/vendor/deck-runtime.js`):

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial --subtitles on --speed 1 --pace normal
```

Consult only the chosen preset section in [references/styles-catalog.md](references/styles-catalog.md) when you need its visual token details.

## Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING

Load [references/copy-and-review.md](references/copy-and-review.md) and audit planned titles, labels, subtitles, and closing copy BEFORE writing HTML:
- **Technical topics**: Keep canonical engineering nouns (`Executor Session`, `Outbox`, `Budget Guard`, etc.), ban folksy slang (`临时工`, `拉电闸`, etc.), and bridge `frontend` readers with 2–3 line isomorphic JS/TS snippets + exact constraint delta.
- **All topics**: Strip corporate/AI buzzwords (`底座`, `抓手`, `赋能`, etc.) and `"不是……而是……"` flips; verify every date, figure, and source citation.

## Step 3: Author Freeform Slides & Physical Motion

Load [references/design-and-motion.md](references/design-and-motion.md). Focus edits cleanly inside the two marked regions:
- `<!-- SLIDES_START --> ... <!-- SLIDES_END -->`: Author freeform `<section class="slide" data-slide-id="...">` markup. Static hand-written inline `<svg id="...">` elements are automatically preserved across navigation and `E`-key export (only initially empty or `data-dynamic-svg` SVGs are cleared on replay).
- `/*SLIDE_ANIMATIONS_START*/ ... /*SLIDE_ANIMATIONS_END*/`: Register animations by `data-slide-id` in `window.SLIDE_ANIMATIONS[slideId](slide, step, tl, h)` using provided helpers (`drawRough`, `roughRect`, `roughArrow`, `drawRiver`, `drawMountains`, `drawFlag`, `drawLocationPin`, `cueSub`, `makeTl`, etc.). For maps/campaigns/geography slides, ALWAYS use watercolor rivers (`drawRiver`), shaded mountain ranges (`drawMountains`), faction flags (`drawFlag`), inline `.ed-legend` in `.ed-meta`, and `>= 14px` place labels — never bare 1px rivers, empty unit circles, or `^` carets.
- **Optional hooks**: Q&A (`#qaGrid` + `/*QA_DATA_START*/`) is strictly optional; any custom interactive tab slide can add `data-deck-item="0..N"` + `data-deck-item-panel` for `1–9` keys, auto-play, and full video narration/traversal; visual-heavy low-text slides can set `data-dwell="6500"`; per-slide/per-step voiceover overrides can use `data-narration="..."` / `data-narration-step-1="..."`. **When `--output` includes `video`/`both`**, always author clean per-beat `data-narration-step-<n>` or `cueSub` lines even on subtitle-off styles (`mechanism`/`keynote`), keeping strict **one-beat-one-meaning parity** (never preview step `k+1`'s reveal inside step `k`'s narration).
- **Guardrails**: Zero CSS `100vh`, explicit dark button ink, readable contrast (`>= 3:1`), `min-width: 0; overflow-wrap: anywhere;` on Grid/Flex children, dedicated Cover Title Slide on Slide 1 (visible `<h1>`, no inner-page eyebrow on cover/outro), physical `.ed-map-split` isolation for map + note cards, SVG text inside `x ∈ [28, viewBoxW - 28]` & top 80% height above subtitle lane, and keep `window.__DECK_CONFIG__` + `window.__EZ_DECK_BOOT__()`. *(Load [references/editor-and-export.md](references/editor-and-export.md) only if troubleshooting editor export or advanced recording flags.)*

## Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --out-dir /path/to/frames
```

Pass `--playwright-from /path/to/package.json` if `playwright` lives in another workspace. Must exit `0` (`pass: true`, `svgOk: true`, `controlsOk: true`, `editorOk: true`, `has100vh: false`, `whiteButtonIssues: []`, `lowContrastIssues: []`, `coverIssues: []`, `overflowPages: []`, `hiddenPages: []`). Fix any reported `svgTextOverlaps`, `svgDomOverlaps`, `svgPathTextCollisions`, `svgTextClips`, or `subtitleCollisions` before proceeding.

## Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED

1. Open rendered PNGs in `/path/to/frames` and inspect for clipping, overlapping arrows/labels, orphan wraps, and column voids.
2. Re-check copy and structure against [references/copy-and-review.md](references/copy-and-review.md) P0/P1 rubric (including anti-rigid-template compliance) and fix every defect.

## Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED

Inline local `rough.js`, `gsap.min.js`, and `deck-runtime.js` into a zero-dependency offline HTML and re-verify:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --offline
```

**Only when `--output video|both` or explicitly requested**, record crisp **1920×1080 (1080p)** narrated `.mp4` (recommended, H.264+AAC) or `.webm` (VP8+Opus):

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/deck.mp4 \
  --resolution 1080p --tts auto --voice yunxi --subtitles on --speed 1 --pace normal --qa-mode all \
  [--bgm /path/to/bgm.mp3]
```

The recorder uses a 3-pass lossless-frame audio-driven pipeline: (1) scans narration per step/item and batch-synthesizes TTS audio + sentence timing cues (cross-platform `edge-tts` by default, fallback to OpenAI-compatible API / macOS `say` / `--tts none`), (2) renders at 1080p and pipes lossless PNG frames via CDP directly into a wall-clock-anchored `ffmpeg` encoder (zero Frame 0 white screen, zero double-lossy JPEG→VP8 blur, scaled live sentence-synced subtitles via `--subtitle-mode synced`, clean slide-change clearing & full interactive traversal), and (3) stream-copies video (`-c:v copy`) while muxing `48 kHz` loudness-normalized voiceover (`-16 LUFS`) + optional low-volume fading BGM (optional `--export-srt`).

## Anti-Patterns (Strictly Forbidden)

- **Rigid template cloning**: Forcing an 8-card Q&A ending onto a history/science/narrative deck, or cloning fixed starter slots instead of designing around the story.
- **Burying video conclusions in hidden tabs**: Putting the core summary of a video deck inside click-to-switch panels instead of a linear readable closing slide.
- **Dumbing down engineering architecture with folksy slang** or wrapping static bullet summaries in `.r-card` borders with plain fade-in.
- **Cyber-neon dark slop, uninspected delivery, dark-host white buttons, Grid blowout, or CSS `100vh`**.

## Pre-Delivery Checklist

- [ ] Audience, visual surface, closing pattern, and output options aligned with user intent.
- [ ] Layouts & closing slide crafted for the topic (zero mechanical 8-card Q&A filler).
- [ ] Pre-generation copy & fidelity gate passed (facts verified, zero AI buzzwords, technical nouns preserved).
- [ ] `audit-deck.mjs --offline` exits 0 (`pass: true`, `offlineInlined: true`, `svgOk: true`, `lowContrastIssues: []`, `coverIssues: []`, `controlsOk: true`, `editorOk: true`).
- [ ] Rendered PNG screenshots visually inspected; zero clipping, overlap, or misaligned trajectories.
- [ ] If video was exported, `actualDurationSec` and `timeline` confirm unhurried reading pace and full interactive traversal.
- [ ] Final reply gives exact offline HTML path (plus `.mp4`/`.webm` & duration if generated), QA summary, and shortcuts (`Space/→` next, `←` prev, `P` pause, `[` / `]` speed, `0` 1x, `A` auto-play, `R` replay, `C` subtitles, `G` TOC, `N` notes, `E` edit/export, `F` fullscreen).
