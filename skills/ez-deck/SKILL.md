---
name: ez-deck
description: "Create interactive 16:9 hand-drawn motion HTML slide decks (Rough.js + GSAP) with 3 decoupled visual layouts (editorial, mechanism, keynote) x 6 color themes (default, noir, ink, mint, swiss, slate), cross-domain motion primitives (maps, packet flows, queues, app windows, device frames, timelines, charts, kinetic stats), frameless ad mode (--chrome none), WYSIWYG editing (E key), one-command env setup (setup-env.mjs), step-by-step Playwright QA with contact-sheet previews, and narrated 1080p MP4/WebM export with silence-trimmed TTS & auto-ducked BGM. Pairs with ez-explain (--mode deck-brief). Triggers: 'ez-deck', '手绘 PPT', '动效 PPT', '做个动效 PPT', '把文档做成交互幻灯片', '交互原型 PPT', '发布会 PPT', '产品广告视频', 'HTML 演示文稿', '录屏导出 PPT 视频', '配音 PPT 视频', 'handdrawn deck', 'motion slides'."
argument-hint: "[topic/source] [--style editorial|mechanism|keynote] [--theme default|noir|ink|mint|swiss|slate] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--speed 0.5..2] [--pace slow|normal|fast] [--chrome full|minimal|none] [--voice yunxi|xiaoxiao|yunjian] [--bgm auto|minimal|upbeat|ambient|<file>] [--quick]"
metadata:
  category: learning-and-explanation
  version: "2.4.0"
---

# Ez-Deck (Handdrawn Motion Deck)

IRON LAW: Never deliver a text-wall, a wireframe-card summary, a mechanically cloned rigid template (such as forcing an 8-card Q&A ending onto a story/history/video deck), folksy slang distorting engineering nouns, or an unverified HTML deck. Treat `--style` scaffolds strictly as **visual surfaces + shared playback/editor runtime (`assets/vendor/deck-runtime.js`)**, design every layout and closing slide freely around the topic's causal spine, verify every deck in headless 1280×720 Chromium (`audit-deck.mjs`), and record videos with **animation-complete waiting + character-aware reading dwell**.

## Parameters (`$ARGUMENTS`)

Parse optional flags first. When omitted (and `--quick` is unset), collect missing choices in **one single interactive intake card** during Step 1.

| Flag | Values | Default | Behavior |
|---|---|---|---|
| `--style` | `editorial` \| `mechanism` \| `keynote` | Ask in Step 1 (`editorial` under `--quick`) | Selects the visual surface scaffold in `assets/templates/<style>.html` |
| `--theme` | `default` \| `noir` \| `ink` \| `mint` \| `swiss` \| `slate` | `default` | Decoupled color palette skin (`noir` studio dark, `ink` Xuan-paper oriental, `mint` clean report, `swiss` editorial grid, `slate` executive navy); runtime `?theme=` supported |
| `--audience` | `tech` \| `frontend` \| `non-tech` \| `<custom>` | Ask in Step 1 (`tech` under `--quick`) | Controls conceptual depth and whether to insert a prerequisite primer slide |
| `--output` | `html` \| `video` \| `both` | `html` | Default delivers standalone offline HTML only; records narrated `.mp4` (`.webm` also supported) only on `video`/`both` or explicit request |
| `--subtitles` | `on` \| `off` | `on` (`editorial`); `off` (`mechanism`/`keynote`) | Sets `window.__DECK_CONFIG__.subtitles`; runtime toggle via `C` or `?subtitles=on\|off` |
| `--speed` | `0.5`..`2` (`0.25`..`3`) | `1` | Default animation playback speed; runtime adjustable via toolbar, `[` / `]` / `0`, `?speed=`, and video `--speed` |
| `--pace` | `slow` \| `normal` \| `fast` | `normal` | Reading dwell, pause cadence & TTS rate (`fast` uses crisp ad pauses and disables still-image tuning) |
| `--chrome` | `full` \| `minimal` \| `none` | `full` | Slide chrome framing (`none` hides progress bar & footer for clean full-bleed commercial ad shorts) |
| `--voice` | `yunxi` \| `xiaoxiao` \| `yunjian` \| `<id>` | `yunxi` (`zh-CN-YunxiNeural`) | Voice preset for narrated video export (`--tts auto\|edge\|openai\|macos\|none`) |
| `--bgm` | `auto` \| `minimal` \| `upbeat` \| `ambient` \| `<file>` | none | Royalty-free synthesized ambient bed (`auto` picks `upbeat` on `--pace fast`) or custom audio with voice ducking |
| `--quick` | boolean flag | `false` | Skips intake card & outline gate; infers defaults and builds autonomously |

## Workflow Checklist

```
Handdrawn Motion Deck Progress:

- [ ] Step 1: Single Intake Card, Fact-Check & Freeform Storyboard ⛔ BLOCKING
  - [ ] 1.1 Collect missing choices in ONE intake card; skip if `--quick` or all flags provided
  - [ ] 1.2 Verify real facts/code/docs/history/numbers (tag simulated values as `示意`)
  - [ ] 1.3 Load `references/layout-patterns.md`; plan single-spine Storyboard + topic-fit closing slide; confirm unless `--quick`
- [ ] Step 2: Environment Preflight / One-Command Setup & Initialize Compact Visual Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/record-deck-video.mjs --check-env` once; if `missingDeps` is non-empty, ask to run `node <skill>/scripts/setup-env.mjs` (auto-installs Playwright/Chromium/imageio-ffmpeg/edge-tts into `~/.cache/ez-deck-runtime`) — NEVER silently skip browser QA
  - [ ] 2.2 Run `node <skill>/scripts/init-deck.mjs <output.html> --style <style> [--theme <theme>] [--subtitles on|off] [--speed <rate>] [--pace <pace>] [--chrome full|minimal|none]`
- [ ] Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING
  - [ ] 2.5.1 Load `references/copy-and-review.md` and audit planned copy, dates, arithmetic & arrow directions BEFORE writing HTML
- [ ] Step 3: Author Freeform Slides & Physical Motion
  - [ ] 3.1 Load `references/design-and-motion.md` (includes one-page Helper Cheat Sheet — no need to inspect `deck-runtime.js`); edit ONLY `<!-- SLIDES_START -->` and `/*SLIDE_ANIMATIONS_START*/`
  - [ ] 3.2 Use native SVG `[data-step]`/`[data-step-only]`, `revealOnce`/`stepSwap`, scoped `.svg-halo`, and cross-domain primitives; preserve zero `100vh` & dark-host contrast
- [ ] Step 4: Step-by-Step Browser QA & Contact-Sheet Generation ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir> [--all-steps]` (stdout emits compact summary <2KB; full JSON saved to `<frames-dir>/audit-report.json`; 2×2 `sheet-*.png` auto-generated)
  - [ ] 4.2 Confirm `pass: true` (0 errors, 0 overflow, 0 hidden steps, 0 `stepLeakIssues`, 0 `svgShapeTextCollisions`, 0 `svgPathTextCollisions`, 0 `subtitleCollisions`, 0 `detachedGsapWarnings`)
- [ ] Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect generated `sheet-01.png`, `sheet-02.png`... contact sheets FIRST (saves 75% image context & steps), then open individual `pXX.png` only where an issue appears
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
   - **Style (`--style`) & Optional Color Theme (`--theme`)**:
     - `editorial` — 手账电影风（暖点阵纸 + ≥55% 留白 + 默认字幕；适合历史/科普/教程/故事）
     - `mechanism` — 交互机制对比风（双角柔光 + 蓝/赭对照体系；适合架构评审、方案横向对照）
     - `keynote` — 清透陶瓷白发布风（亮白舞台 + 钴蓝/珊瑚橙 + 纯白应用窗与 Kinetic 大字；商业短片配 `--chrome none --pace fast --bgm auto`）
     - **Theme skin (`--theme`)**：任选其一叠加到上述任一布局以打破审美疲劳：`noir`（暗夜精工）、`ink`（青绿宣纸水墨）、`mint`（薄荷研报）、`swiss`（瑞士国际主义）、`slate`（暮光深蓝商务）或 `default`。
   - **Output & Subtitles (`--output`, `--subtitles`)**: Default is offline HTML only; ask whether to also export narrated `.mp4` video (and preferred voice/BGM if needed).
2. **Audience Calibration**:
   - `tech`: Skip basic primers; state topic coordinate in 1 line and go straight to mechanisms.
   - `frontend` / `non-tech` / custom: Ground topic context and insert 1 compact Prerequisite slide (3–4 terms); never cite an undefined external system/name mid-deck.
3. **Single Causal Spine & Freeform Closing**:
   - Load [references/layout-patterns.md](references/layout-patterns.md). Verify each slide answers the question raised by the previous slide, and define each slide's **(a) Concrete Visual Object**, **(b) Observable Motion**, and **(c) 3-Second Takeaway**.
   - Pick a topic-fit closing pattern (Panoramic Recap Map/Timeline, Cheat Sheet, 3-Takeaway Reflection, Action/Reading List, Stepwise Deep-Dive, or optional Q&A). **When `--output` includes `video`/`both`, avoid hiding key takeaways inside click-to-switch Q&A tabs unless explicitly requested.**
   - Confirm outline & slide count unless `--quick`.

## Step 2: Environment Preflight / One-Command Setup & Initialize Visual Scaffold

Run one 1-second check first instead of ad-hoc probing (`env-detect.mjs` auto-detects Playwright, Chromium caches, `imageio-ffmpeg`, `edge-tts`, and `~/.cache/ez-deck-runtime`):

```bash
node <skill>/scripts/record-deck-video.mjs --check-env
# If missingDeps is non-empty (e.g. missing Playwright/Chromium/ffmpeg/edge-tts),
# preview or auto-install cleanly into ~/.cache/ez-deck-runtime (zero project pollution):
node <skill>/scripts/setup-env.mjs --dry-run
node <skill>/scripts/setup-env.mjs
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial [--theme default|noir|ink|mint|swiss|slate] --subtitles on --speed 1 --pace normal [--chrome full|minimal|none]
```

Never silently skip Playwright QA when `readyForQa: false`; either run `setup-env.mjs` (with user consent if installing in a local environment) or explicitly disclose unverified status if offline/restricted. Consult only the chosen preset/theme section in [references/styles-catalog.md](references/styles-catalog.md) when you need token details.

## Step 2.5: Pre-Generation Copy & Fidelity Gate ⛔ BLOCKING

Load [references/copy-and-review.md](references/copy-and-review.md) and audit planned titles, labels, subtitles, and closing copy BEFORE writing HTML:
- **Technical topics**: Keep canonical engineering nouns (`Executor Session`, `Outbox`, `Budget Guard`, etc.), ban folksy slang (`临时工`, `拉电闸`, etc.), and bridge `frontend` readers with 2–3 line isomorphic JS/TS snippets + exact constraint delta.
- **All topics**: Strip corporate/AI buzzwords (`底座`, `抓手`, `赋能`, etc.) and `"不是……而是……"` flips; verify every date, figure, and source citation.

## Step 3: Author Freeform Slides & Physical Motion

Load [references/design-and-motion.md](references/design-and-motion.md). Focus edits cleanly inside the two marked regions:
- `<!-- SLIDES_START --> ... <!-- SLIDES_END -->`: Author freeform `<section class="slide" data-slide-id="...">` markup. Static hand-written inline `<svg id="...">` elements are automatically preserved across navigation and `E`-key export (only initially empty or `data-dynamic-svg` SVGs are cleared on replay).
- `/*SLIDE_ANIMATIONS_START*/ ... /*SLIDE_ANIMATIONS_END*/`: Register animations by `data-slide-id` in `window.SLIDE_ANIMATIONS[slideId](slide, step, tl, h)` using the one-page cheat sheet in `references/design-and-motion.md` (covering idempotent step helpers, maps, tech queues/packet flows, product UI/notifications, news timelines/charts, and ad hero stats/device frames). **Never call bare `gsap.to/fromTo/timeline` outside `tl`**, and apply `.svg-halo` ONLY to labels crossing map strokes (never on white cards or dark blocks).
- **Optional hooks**: Q&A (`#qaGrid` + `/*QA_DATA_START*/`) is strictly optional; custom tabs use `data-deck-item="0..N"` + `data-deck-item-panel`; visual-heavy slides can set `data-dwell="6500"`; decouple spoken voiceover (`data-narration-step-<n>`) from clean written subtitles (`data-subtitle-step-<n>`) so TTS pronunciation hacks (`二零二五年`) never leak onto screen. Keep strict **one-beat-one-meaning parity** (Step `k` reveals ONLY what Step `k` narrates).
- **Guardrails**: Zero CSS `100vh`, explicit dark button ink, readable contrast (`>= 3:1`), body/diagram fonts `>= 12px` (map labels `>= 14px`), `min-width: 0; overflow-wrap: anywhere;`, dedicated Cover `<h1>` on Slide 1, wrap shortcut hints in `<span class="hint-interactive">` (auto-hidden in video), keep `.s-foot` at the bottom without lifting it into the 2-line subtitle lane (`bottom: 52–112px`), and keep `window.__DECK_CONFIG__` + `window.__EZ_DECK_BOOT__()`. *(Load [references/editor-and-export.md](references/editor-and-export.md) only if troubleshooting editor export or advanced recording flags.)*

## Step 4: Step-by-Step Browser QA & Contact-Sheet Generation ⚠️ REQUIRED

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --out-dir /path/to/frames --all-steps
```

`audit-deck.mjs` emits a compact stdout summary (< 2 KB so stdout is never truncated; full JSON is saved automatically to `<out-dir>/audit-report.json`; pass `--verbose` for full stdout) and automatically builds 2×2 contact sheets (`<out-dir>/sheet-01.png`, `sheet-02.png`...). Must exit `0` (`pass: true`, `svgOk: true`, `controlsOk: true`, `editorOk: true`, empty `blockers`). Also clear any `warnings.detachedGsapWarnings`, `warnings.deadGroupWarnings`, `warnings.stepFlashWarnings`, or `warnings.tinyFontWarnings` before proceeding.

## Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED

1. Open the generated 2×2 contact sheets (`sheet-01.png`, `sheet-02.png`...) FIRST to inspect the entire deck in 2–4 image reads (avoids burning step budget or bloating multimodal context); open individual `pXX.png` frames only to zoom into suspected defects.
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
- **Cyber-neon dark slop, uninspected delivery, dark-host white buttons, Grid blowout, or CSS `100vh`**.

## Pre-Delivery Checklist

- [ ] Audience, visual surface, closing pattern, and output options aligned with user intent.
- [ ] Layouts & closing slide crafted for the topic (zero mechanical 8-card Q&A filler).
- [ ] Pre-generation copy & fidelity gate passed (facts verified, zero AI buzzwords, technical nouns preserved).
- [ ] `audit-deck.mjs --offline` exits 0 (`pass: true`, `offlineInlined: true`, `svgOk: true`, `lowContrastIssues: []`, `coverIssues: []`, `controlsOk: true`, `editorOk: true`).
- [ ] Rendered PNG screenshots visually inspected; zero clipping, overlap, or misaligned trajectories.
- [ ] If video was exported, `actualDurationSec` and `timeline` confirm unhurried reading pace and full interactive traversal.
- [ ] Final reply gives exact offline HTML path (plus `.mp4`/`.webm` & duration if generated), QA summary, and shortcuts (`Space/→` next, `←` prev, `P` pause, `[` / `]` speed, `0` 1x, `A` auto-play, `R` replay, `C` subtitles, `G` TOC, `N` notes, `E` edit/export, `F` fullscreen).
