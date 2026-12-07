---
name: handdrawn-motion-deck
description: "Create interactive hand-drawn motion HTML slide decks (16:9) with Rough.js sketchy strokes, GSAP physical animations, before-vs-after prototype comparisons, built-in visual WYSIWYG editing (press E to edit text/images and export offline HTML), automated Playwright browser QA, and HD video recording. Use when the user asks to make a hand-drawn PPT, animated HTML presentation, interactive prototype deck, architecture comparison slides, product launch keynote, technical sharing deck, or export a slide deck to video. Triggers: '手绘 PPT', '动效 PPT', '交互原型 PPT', '发布会 PPT', 'HTML 演示文稿', '技术分享幻灯片', '手绘风幻灯片', 'handdrawn deck', 'motion slides', 'interactive keynote', 'animated presentation', 'Rough.js slides', '录屏导出 PPT 视频'."
---

# Handdrawn Motion Deck

IRON LAW: Never deliver a text-wall, a wireframe-card summary, nested box-in-box clutter, or an unverified HTML slide deck. Craft every slide like an editorial hand-drawn animated film on warm dot-grid notebook paper: generous whitespace (≥55%), at most 2 low-saturation Morandi accent colors per frame, a single focal stage evolving over time (real terminal typing, ticking timers, bouncing gates, dropping background jobs, breaker levers, cable rewiring), and optional time-synced subtitles. Every deck MUST pass real 1280×720 headless browser verification with zero console errors, zero overflow, readable dark-host button contrast, and visually inspected final-state screenshots.

## Workflow Checklist

Copy and track progress through all 7 steps:

```
Handdrawn Motion Deck Progress:

- [ ] Step 1: Fact-Check & Concrete Scene Storyboard ⛔ BLOCKING
  - [ ] 1.1 Verify real facts/code/docs/numbers (never fabricate metrics or architecture)
  - [ ] 1.2 Plan a Scene Storyboard: for EVERY mechanism slide, define (a) Concrete Object, (b) Physical Motion / State Change, (c) 3-second visual takeaway — reject "3–4 text boxes + fade-in" slides
  - [ ] 1.3 Confirm outline & page count with user (skip only if user authorized autonomous build)
- [ ] Step 2: Initialize Deck Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/init-deck.mjs <output.html>` (keep file light while editing; defer offline bundling to Step 6)
  - [ ] 2.2 Load `references/design-and-motion.md` for palette, `SLIDE_ANIMATIONS[slideId]` routing & layout patterns
- [ ] Step 3: Author Slides & Motion Prototypes
  - [ ] 3.1 Load `references/copy-and-review.md` and enforce de-AI copy rules
  - [ ] 3.2 Build concise slides with Rough.js hand-drawn strokes + slow GSAP motion
  - [ ] 3.3 Keep built-in `E` key visual editor, image slot paste/drop, and offline HTML export intact
- [ ] Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir>`
  - [ ] 4.2 Confirm 0 errors, 0 overflow, 0 hidden steps, 0 `100vh`, and dark-ink button colors
- [ ] Step 5: Visual Screenshot Inspection & Independent Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect rendered PNG screenshots for clipping, overlap, grid blowouts, and alignment
  - [ ] 5.2 Run independent review (or self-audit against `references/copy-and-review.md`) and fix all P0/P1
- [ ] Step 6: Offline Bundling & Optional Video Export ⚠️ REQUIRED
  - [ ] 6.1 Run `node <skill>/scripts/make-offline.mjs <output.html>` to inline Rough.js + GSAP and re-verify with `audit-deck.mjs --offline`
  - [ ] 6.2 Run `node <skill>/scripts/record-deck-video.mjs <output.html> <output.webm>` when video is requested
- [ ] Step 7: Deliver
  - [ ] 7.1 Deliver standalone HTML path, QA summary, editing instructions (`E` key), and optional `.webm` video
```

## Step 1: Fact-Check & Content Outline ⛔ BLOCKING

Before writing any HTML:
1. **Ground every claim in real evidence**: Read local files, git repos, databases, or official docs first. Mark simulated/illustrative values explicitly (e.g., `示意` / `目标示意`) — never present guesses as shipped facts.
2. **Choose the right slide rhythm**:
   - **Cover (P01)**: Clean title + 2×2 agenda grid (two cards per row, never a cramped 4-column row) + minimal hand-drawn emblem. Omit noisy version badges or dates unless requested.
   - **Overview / Data slides (`data-auto="true"`)**: Play smoothly from start to finish automatically without requiring step clicks.
   - **Comparison / Mechanism slides (`data-max-step="2"` or `"3"`)**: Use Left = Current / System A vs Right = Upgraded / System B interactive prototype contrast, driven smoothly by presenter clicker (`Space` / `ArrowRight`).
   - **Final Q&A slide**: 4×2 interactive question buttons (keyboard `1–8` + click) with a hand-drawn answer panel.
3. **Concrete Artifact Translation (Mandatory)**: Never summarize knowledge by stacking 3–4 sketchy text cards (`r-card`) with fade-in. Before coding each slide, answer: *What real-world or UI object embodies this mechanism, and what visibly moves, bounces, stamps, switches, or transforms across time?* Aim for ≥ 65% of each mechanism slide to be live animated artifacts/prototypes, with minimal concise labels. If a slide still needs > 120 Chinese chars (~80 English words), split it.

## Step 2: Initialize Deck Scaffold

Run the deterministic scaffold script from the skill directory (replace `<skill>` with this skill's folder path):

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html
```

- Start **without** `--offline` so the working file stays compact (~20 KB) while authoring slides; run `make-offline.mjs` at Step 6 to inline `rough.js` and `gsap.min.js` before delivery.
- Load [references/design-and-motion.md](references/design-and-motion.md) before authoring custom SVG diagrams or CSS layouts.

## Step 3: Author Slides & Motion Prototypes

Load [references/copy-and-review.md](references/copy-and-review.md) before writing slide copy. Apply these non-negotiable guardrails:
- **Title format**: Use `类别：具体结论` (e.g., `架构对比：单核状态机 vs 多角色异步编排`) instead of vague slogans or double-colon stacks.
- **Readable numbers**: Format Chinese numbers ≥ 10,000 cleanly with `w` (e.g., `2.89w`, `18.48w`) while keeping exact units consistent across slides.
- **Editorial dot-grid paper aesthetic**: Warm dot-grid notebook paper (`#f6f1e6` + `24px` dot grid + soft vignette), warm brown-black ink (`#352a22`), humanist/handwritten short titles (4–8 Chinese chars) with a title-width sketchy terracotta wave underline, and **at most 2 low-saturation Morandi accents per frame** (terracotta `#c45a3c`, amber `#c28232`, sage `#3d7a5a`, slate `#3c6e9c`). Avoid neon/primary rainbow clutter and avoid wrapping slides in nested outer container boxes.
- **Optional time-synced subtitles**: Support configurable subtitles (`window.__DECK_CONFIG__.subtitles`, `C` key toggle, `?subtitles=on|off` URL param, and `--subtitles on|off` in video recording). Generate subtitles only when requested (or default enabled with clean one-click off) using `cueSub(tl, at, text)` synced to animation beats, keeping the main canvas free of explanatory prose walls.
- **Protect layout & dark hosts**:
  - NEVER use `100vh` (breaks embedded previews); scale the fixed `1280×720` stage proportionally via ResizeObserver.
  - Lock `<button>` text color explicitly (`#272019` / active `#1d4ed8`) so dark-mode hosts injecting `--foreground: #ffffff` cannot turn buttons white-on-white.
  - Put `min-width: 0; overflow-wrap: anywhere;` on every CSS Grid / Flex child that contains code, JSON, or long identifiers.
- **Preserve the built-in editor**: Keep `window.__API__`, `qaData` markers (`/*QA_DATA_START*/` / `/*QA_DATA_END*/`), and `#editBar` intact so users can press `E` to edit text, paste/drop screenshots into cards, and export a clean offline HTML. See [references/editor-and-export.md](references/editor-and-export.md) if customizing editable selectors.

## Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED

Run the automated Playwright audit script (tests 1280×720 rendering, injects dark-host `--foreground: #ffffff`, walks every slide and step, checks overflow/errors/button contrast, and captures PNGs):

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --out-dir /path/to/frames
```

**Passing bar (must all be 0 / PASS before moving on)**:
- `errors`: `0` (no `pageerror`, no `console.error`)
- `overflow`: `0` on every slide (`scrollHeight <= clientHeight` and `scrollWidth <= clientWidth`)
- `hiddenSteps`: `0` after advancing to `maxStep` (script calls `finishAnimations()` before capturing final-state PNGs)
- `whiteButtonText`: `0` under injected dark-host CSS variables
- `has100vh`: `false` (checked on CSS/inline styles only)
- `editorOk`: `true` (built-in `E` key editor opens, exposes exporter, and exits cleanly)

If Playwright is not installed in the current working directory, pass `--playwright-from /path/to/package.json` or install `playwright` once.

## Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED

1. Open and visually inspect the generated PNG screenshots in `/path/to/frames` (especially dense diagrams, comparison tables, code blocks, roadmap grids, and the Q&A slide).
2. Check every item in [references/copy-and-review.md](references/copy-and-review.md):
   - No clipped text, overlapping SVG labels, single-character orphan lines in card titles, or empty vertical gaps.
   - No fabricated numbers, cross-slide metric contradictions, or AI-jargon buzzwords (`赋能`、`抓手`、`底座`、`闭环`、`沉淀`、`全链路`、`不是……而是……`).
3. When the user requests an independent review (or for high-stakes decks), invoke a separate model/session to review the extracted copy + screenshots, close all P0/P1 findings, and re-run Step 4.

## Step 6: Offline Bundling & Optional Video Export ⚠️ REQUIRED

Before final delivery, inline local Rough.js and GSAP so the deck works with zero internet access, then re-verify offline:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --offline
```

When the user asks for a video preview or shareable recording (pass `--subtitles on` or `--subtitles off` as requested):

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/deck.webm --subtitles on
```

## Anti-Patterns (Strictly Forbidden)

- **Box-in-box nesting & rainbow clutter**: Drawing an outer border around a left/right container holding 4 more colored boxes across 6 saturated hues (electric blue + bright green + purple + red). Keep ≥55% open dot-grid paper and ≤2 Morandi accents per slide.
- **Wireframe-text summary masquerading as animation**: Wrapping bullet-point summaries in hand-drawn `.r-card` borders with a simple opacity fade-in and calling it a motion deck. Every mechanism slide must depict concrete moving objects or live UI state transitions (see `references/design-and-motion.md` Section 5).
- **Cyber-neon dark slop**: Generating generic dark-purple glowing gradients instead of warm paper + Rough.js hand-drawn ink aesthetics.
- **Text wall disguised as slides**: Packing 300+ words of bullet paragraphs into cards without visual hierarchy, prototypes, or step animations.
- **Fake "visuals"**: Putting static plain boxes with zero Rough.js drawing or GSAP motion and calling it a motion deck.
- **Uninspected delivery**: Declaring success from HTML generation alone without running `audit-deck.mjs` and looking at rendered screenshots.
- **Dark-host blind spot**: Relying on browser default button `color` inheritance, causing invisible white text inside dark-mode IDE/chat viewers.
- **Grid blowout**: Placing unformatted JSON/URLs/paths in CSS Grid cards without `min-width: 0` or line breaks.
- **Hardcoded `100vh`**: Breaking inline iframe embeds and non-16:9 screens.

## Pre-Delivery Checklist

- [ ] Every factual claim, code path, and metric verified against primary sources (or clearly tagged `示意`).
- [ ] Cover uses 2×2 agenda layout; overview/data pages auto-play; comparison pages animate Left vs Right step-by-step.
- [ ] `audit-deck.mjs` exits 0 with `errors: 0`, `overflow: 0`, `hiddenSteps: 0`, `whiteButtonText: 0`, `has100vh: false`, `editorOk: true`.
- [ ] Rendered PNG screenshots inspected visually; zero clipped text, overlap, or misaligned arrows.
- [ ] Built-in `E` key visual editor + offline export verified working without internet access.
- [ ] Final reply states exact HTML path (and `.webm` path if recorded), key findings/limits, and shortcut hints (`F` fullscreen, `Space/→` next, `E` edit & save).
