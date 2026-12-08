---
name: ez-deck
description: "Create interactive 16:9 hand-drawn motion HTML slide decks with Rough.js sketchy strokes, GSAP physical animations, audience-calibrated depth, 3 distinct style presets (editorial dot-grid film, mechanism side-by-side comparison, product launch keynote), built-in WYSIWYG editing (press E to edit text/images and export offline HTML), automated Playwright dark-host browser QA, and optional HD video recording. Pairs with ez-explain (--mode deck-brief) for upstream knowledge digestion. Use when the user asks to make a hand-drawn PPT, animated HTML presentation, interactive prototype deck, architecture comparison slides, product launch keynote, technical sharing deck, or export a slide deck to video. Triggers: 'ez-deck', '手绘 PPT', '动效 PPT', '交互原型 PPT', '发布会 PPT', 'HTML 演示文稿', '技术分享幻灯片', '手绘风幻灯片', 'handdrawn deck', 'motion slides', 'interactive keynote', 'animated presentation', 'Rough.js slides', '录屏导出 PPT 视频'."
argument-hint: "[topic/source] [--style editorial|mechanism|keynote] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--quick]"
metadata:
  category: learning-and-explanation
  version: "2.2.0"
---

# Ez-Deck (Handdrawn Motion Deck)

IRON LAW: Never deliver a text-wall, a wireframe-card summary, dumbed-down folksy analogies that distort engineering concepts, or an unverified HTML slide deck. Pick the right style preset (`editorial` / `mechanism` / `keynote`), adapt conceptual depth to the real audience, enforce pre-generation terminology fidelity, and verify every deck in a real 1280×720 headless browser with zero console errors, zero overflow, readable dark-host button contrast, and visually inspected final-state screenshots.

## Parameters (`$ARGUMENTS`)

Parse optional flags from user arguments before starting. When flags are omitted (and `--quick` is not set), collect missing choices in **one single interactive intake card** during Step 1 — never ask multiple back-and-forth setup rounds.

| Flag | Values | Default | Behavior |
|---|---|---|---|
| `--style` | `editorial` \| `mechanism` \| `keynote` | Ask in Step 1 (`editorial` under `--quick`) | Selects independent template in `assets/templates/<style>.html` |
| `--audience` | `tech` \| `frontend` \| `non-tech` \| `<custom>` | Ask in Step 1 (`tech` under `--quick`) | Controls terminology depth and whether to insert a prerequisite primer slide |
| `--output` | `html` \| `video` \| `both` | `html` | Default delivers standalone offline HTML only; records `.webm` only on `video`/`both` or explicit user request |
| `--subtitles` | `on` \| `off` | `on` for `editorial`; `off` for `mechanism` & `keynote` | Sets default in `window.__DECK_CONFIG__.subtitles`; all 3 styles support runtime `C` key & `?subtitles=on\|off` |
| `--quick` | boolean flag | `false` | Skips intake card & outline confirmation gate; infers sensible defaults and builds autonomously |

## Workflow Checklist

```
Handdrawn Motion Deck Progress:

- [ ] Step 1: Single Intake Card, Fact-Check & Scene Storyboard ⛔ BLOCKING
  - [ ] 1.1 Collect missing choices in ONE intake card (Audience, Style, Output/Subtitles); skip if `--quick` or all flags provided
  - [ ] 1.2 Verify real facts/code/docs/numbers (never fabricate metrics or architecture)
  - [ ] 1.3 Plan Scene Storyboard (+ 1 prerequisite primer slide when audience is non-`tech`); confirm outline unless `--quick`
- [ ] Step 2: Initialize Style-Specific Scaffold
  - [ ] 2.1 Run `node <skill>/scripts/init-deck.mjs <output.html> --style <style> [--subtitles on|off]` (defer `--offline` to Step 6)
  - [ ] 2.2 Load `references/styles-catalog.md` and `references/design-and-motion.md`
- [ ] Step 2.5: Pre-Generation Copy & Terminology Fidelity Gate ⛔ BLOCKING
  - [ ] 2.5.1 Load `references/copy-and-review.md` and audit outline, titles, node labels, subtitles, and Q&A BEFORE writing HTML
  - [ ] 2.5.2 Strip over-simplified folksy analogies/coined slang and corporate buzzwords; preserve accurate engineering nouns
- [ ] Step 3: Author Slides & Physical Motion Prototypes
  - [ ] 3.1 Build slides with Rough.js strokes + calm GSAP motion routed by `SLIDE_ANIMATIONS[slideId]`
  - [ ] 3.2 Preserve dark-host contrast shield, zero `100vh`, `E` key visual editor, and offline HTML exporter
- [ ] Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED
  - [ ] 4.1 Run `node <skill>/scripts/audit-deck.mjs <output.html> --out-dir <frames-dir>`
  - [ ] 4.2 Confirm 0 errors, 0 overflow, 0 hidden steps, 0 `100vh`, dark-ink buttons, and `editorOk: true`
- [ ] Step 5: Visual Screenshot Inspection & Independent Review ⚠️ REQUIRED
  - [ ] 5.1 Inspect rendered PNG screenshots for clipping, overlap, alignment, and label collisions
  - [ ] 5.2 Audit against `references/copy-and-review.md` P0/P1 rubric and close every defect
- [ ] Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED
  - [ ] 6.1 Run `node <skill>/scripts/make-offline.mjs <output.html>` and re-verify via `audit-deck.mjs --offline`
  - [ ] 6.2 ONLY if `--output video|both` (or explicitly requested), run `record-deck-video.mjs`
- [ ] Step 7: Deliver
  - [ ] 7.1 Deliver offline HTML path (plus `.webm` if requested), QA report, and keyboard shortcuts
```

## Step 1: Single Intake Card, Fact-Check & Storyboard ⛔ BLOCKING

1. **Single Intake Card (unless `--quick` or all flags specified)**: Ask at most **one** compact multi-question card (using interactive question UI if available, otherwise one numbered message) covering only missing items:
   - **Audience (`--audience`)**: `资深技术 / 后端架构 (tech)` | `前端 / 半技术背景 (frontend)` | `非技术 / 产品业务 (non-tech)` | `其他` (if user picks custom/other, allow custom input and ask at most 1 brief follow-up sentence to calibrate background).
   - **Style (`--style`)**:
     - `editorial` — 手账电影风（24px 点阵纸 + ≥55% 留白 + 单焦点终端/时间流演进 + 默认开同步字幕；适合原理科普、教程解说、带字幕视频）
     - `mechanism` — 交互机制对比风（暖纸底 + 左右双栏同屏对照 + 多步物理动效；适合架构评审、方案横向对比）
     - `keynote` — 产品发布宣讲风（2×2 议程封面 + KPI 趋势图 + 手机/聊天交互原型 + 三阶段路线 + Q&A；适合产品发布、季度汇报）
   - **Output & Subtitles (`--output`, `--subtitles`)**: Default is **offline HTML only** (`--output html`); ask whether to also record `.webm` video and whether to override the style's default subtitle toggle.
2. **Audience-Calibrated Context & Progressive Primer**:
   - `--audience tech`: Skip basic primers; state the system context in 1 crisp line on Cover/Slide 2 and enter architectural mechanisms with full engineering precision.
   - `--audience frontend` / `non-tech` / cross-domain custom: Before diving into mechanisms, ground **(a) Topic Context** (where this topic sits in the system/evolution and why it exists) and **(b) 1 dedicated Prerequisite Concepts slide** unpacking 3–4 core terms. **Zero undefined external systems**: never cite an external framework or submodule (`dsh`, `dsh-base`, internal plugin names) in later slides without introducing what it is on the primer or on first mention.
3. **Ground Every Claim, Enforce Single Causal Spine & Plan Concrete Motion**: Read primary source files, git repos, or official docs first. Explicitly tag simulated values (`示意` / `示例数据`). Verify that slides form **one progressive causal spine** (each slide answers the question raised by the previous slide; do not jam unrelated subtopics or jump from config layering to an unrelated security quiz). For every mechanism slide, define **(a) Concrete Object**, **(b) Visible State/Physical Motion**, and **(c) 3-Second Takeaway** — reject "3–4 text cards + fade-in" slides. Confirm outline & page count unless `--quick` or autonomous build was authorized.

## Step 2: Initialize Style-Specific Scaffold

Run the scaffold script matching the chosen `--style` (do **not** pass `--offline` yet so the working file stays compact ~22–28 KB during authoring):

```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial --subtitles on
# or: --style mechanism (subtitles off by default)
# or: --style keynote   (subtitles off by default)
```

Load [references/styles-catalog.md](references/styles-catalog.md) for the chosen preset's component catalog, and [references/design-and-motion.md](references/design-and-motion.md) for shared Rough.js/GSAP recipes and layout guardrails.

## Step 2.5: Pre-Generation Copy & Terminology Fidelity Gate ⛔ BLOCKING

Before writing a single line of slide HTML, load [references/copy-and-review.md](references/copy-and-review.md) and review your entire planned copy (titles, node labels, captions, subtitles, Q&A):
- **Reject over-simplified folksy analogies & coined slang**: NEVER dumb down real architecture into cutesy non-technical labels such as `临时工`, `工单机`, `八人工作室`, `大货车`, `看账本`, `偷师`, `拔线`, `拉电闸`, `好零件`.
- **Preserve accurate engineering nouns**: Keep canonical terms directly in headings and diagram nodes (`Executor Session`, `Outbox`, `Mandate`, `Session Handoff`, `Budget Guard`, `0-Token Gate`, `git worktree`, `SQLite`).
- **Controlled analogy & isomorphic code bridge (non-`tech` audiences)**:
  - For `frontend` audiences, a **2–3 line isomorphic JS/TS code bridge** (e.g., `{ ...baseConfig, ...profile }` followed by the exact engineering constraint that differs) is encouraged to anchor intuition before introducing real backend/Agent mechanics.
  - For `non-tech` audiences, a brief plain-language gloss is allowed ONLY on the prerequisite primer slide or in secondary captions — and MUST immediately map back to the real engineering term.
- **Reject corporate/AI buzzwords**: Strip `底座`, `抓手`, `赋能`, `收口`, `闭环`, `飞轮`, `沉淀`, `全链路`, and `"不是……而是……"` rhetorical flips.

## Step 3: Author Slides & Physical Motion Prototypes

- Register every slide's animation in `SLIDE_ANIMATIONS[slideId]` keyed by `<section class="slide" data-slide-id="...">` — never route by numeric slide index.
- Respect the selected preset's visual contract (`editorial`: ≥55% dot-grid whitespace, ≤2 Morandi accents per frame, no box-in-box nesting; `mechanism`: balanced `.ba-grid` dual columns; `keynote`: auto-play metrics + interactive before/after prototype + symmetric 3-column roadmap).
- Protect layout & dark hosts: NEVER use CSS `100vh`; lock `<button>` ink color explicitly; put `min-width: 0; overflow-wrap: anywhere;` on every Grid/Flex container holding code/JSON/IDs.
- Preserve runtime contracts documented in [references/editor-and-export.md](references/editor-and-export.md): `window.__DECK_CONFIG__` (`/*DECK_CONFIG_START*/`), `/*QA_DATA_START*/`, `#editBar`, `window.__API__` (including `finishAnimations` and `setSubtitles`), and callback-based `replace(..., () => ...)` in `exportEditedHtml()`.

## Step 4: Browser QA & Dark-Host Audit ⚠️ REQUIRED

```bash
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --out-dir /path/to/frames
```

Pass `--playwright-from /path/to/package.json` if `playwright` lives in another workspace. **Every gate must pass (`pass: true`)**: `errors: 0`, `overflowPages: []`, `hiddenPages: []`, `whiteButtonIssues: []`, `has100vh: false`, `editorOk: true`.

## Step 5: Visual Inspection & Independent Review ⚠️ REQUIRED

1. Open and visually inspect rendered PNGs in `/path/to/frames` for clipped labels, colliding arrows, orphan single-character title wraps, and unbalanced column voids.
2. Re-check all copy against [references/copy-and-review.md](references/copy-and-review.md) (especially Terminology Fidelity and P0/P1 rubric). For high-stakes decks, run an independent review session and close all P0/P1 issues before bundling.

## Step 6: Offline Bundling & Conditional Video Export ⚠️ REQUIRED

Inline local `rough.js` + `gsap.min.js` and re-verify offline:

```bash
node <skill>/scripts/make-offline.mjs /path/to/deck.html
node <skill>/scripts/audit-deck.mjs /path/to/deck.html --offline
```

**Only when `--output video` / `--output both` or the user explicitly requests video**, record 1280×720 `.webm` passing the resolved subtitle mode:

```bash
node <skill>/scripts/record-deck-video.mjs /path/to/deck.html /path/to/deck.webm --subtitles on
```

## Anti-Patterns (Strictly Forbidden)

- **Dumbing down architecture with folksy slang**: Calling `Executor Session` "临时工", `Budget Guard` "拉电闸", or `Session Handoff` "拔线" in technical slides.
- **Mixing presets blindly**: Dumping heavy box-in-box cards onto `editorial` dot-grid paper, or omitting concrete left/right interactive contrast in `mechanism`.
- **Wireframe-text summary masquerading as animation**: Wrapping bullet summaries in `.r-card` borders with plain opacity fade-in instead of animating real state transitions.
- **Cyber-neon dark slop, uninspected delivery, dark-host white buttons, Grid blowout, or CSS `100vh`**.

## Pre-Delivery Checklist

- [ ] Audience, style preset, and output/subtitle options aligned with user intent (single intake card or explicit flags).
- [ ] Pre-generation terminology fidelity gate passed: zero folksy coined slang, zero AI buzzwords, accurate engineering nouns preserved.
- [ ] Every claim/metric verified against primary sources (or tagged `示意`).
- [ ] `audit-deck.mjs --offline` exits 0 (`pass: true`, `editorOk: true`, `has100vh: false`, `whiteButtonIssues: []`).
- [ ] Rendered PNG screenshots visually inspected; zero clipping, overlap, or misaligned trajectories.
- [ ] Final reply gives exact offline HTML path (and `.webm` only if generated), QA summary, and shortcuts (`Space/→` next, `R` replay, `C` subtitles, `E` edit & export, `F` fullscreen).
