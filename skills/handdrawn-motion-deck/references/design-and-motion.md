# Design & Motion Specification

Table of Contents:
1. Visual System & Palette
2. Layout & Embedded-Host Guardrails
3. Rough.js & GSAP Motion Recipes
4. Six High-Value Slide Patterns
5. Concrete Artifact Translation Playbook (Anti-Wireframe-Summary)

---

## 1. Visual System & Editorial Dot-Grid Palette

Use an editorial notebook aesthetic inspired by hand-drawn animated explainers (dot-grid paper + soft vignette + low-saturation Morandi ink). **Use at most 2 accent colors per slide**:

| Token | Hex | Usage |
|---|---|---|
| `--paper` | `#f6f1e6` | Dot-grid notebook canvas (`24px` subtle dots + soft inset vignette) |
| `--paper-card` | `#fcfaf4` | Clean ivory card / terminal window surface |
| `--ink` | `#352a22` | Primary warm brown-black ink (never harsh `#000`) |
| `--ink-2` / `--ink-3` | `#6f6154` / `#9b8e80` | Secondary copy, eyebrow metadata, muted labels |
| `--terra` | `#c45a3c` | Terracotta: pain points, waiting bar, blocking gate, breaker lever |
| `--amber` | `#c28232` | Warm amber: secondary system, approval seal, priority VIP slot |
| `--sage` | `#3d7a5a` | Sage green: pass/approved, connected cable, quiet/completed state |
| `--slate` | `#3c6e9c` | Muted slate blue: primary system, active workflow, main terminal |

Typography & whitespace rules:
- **Generous whitespace (≥55% open paper)**: Never nest outer wrapper boxes around sub-boxes. Place one focal artifact (a clean terminal window, a single gate track, one control panel) directly on the dot-grid paper.
- **Editorial eyebrow + short handwritten title**: Top muted eyebrow (`主题 · 02 | 副标`), followed by a crisp **4–8 Chinese char** title in humanist/calligraphic stack (`"Kaiti SC", "STKaiti", "LXGW WenKai", serif`) underscored by a **title-width sketchy wave** (`drawWave`), not a heavy full-width rule or subtitle paragraph.
- **Code & terminals**: Use crisp monospace (`ui-monospace, "SF Mono", Menlo, monospace`) inside a clean ivory terminal (`drawTerminalWindow`) with real commands, Braille spinners (`attachSpinner`), and typewriter output (`typeText`).
- **Optional synced subtitles**: Keep explanatory prose off the canvas; put narration lines in the toggleable dark frosted subtitle capsule (`cueSub(tl, at, text)`, toggled via `C` key, `?subtitles=off`, or `window.__DECK_CONFIG__.subtitles`).

---

## 2. Layout & Embedded-Host Guardrails

1. **Fixed 1280×720 coordinate stage, proportionally scaled**:
   - `.stage-frame` uses `width: 100%; aspect-ratio: 16 / 9; overflow: hidden;`
   - `.stage-canvas` stays fixed at `1280px × 720px` and scales with `transform: scale(w / 1280)` via `ResizeObserver`.
   - Never use `100vh` anywhere in CSS.
2. **Dark-host contrast shield**:
   - Host viewers (IDEs, chat apps) may set `--foreground: #ffffff` and `--background: #141414`.
   - Always force `.stage-frame { color: #272019; }` and `.stage-frame button { color: #272019; }` plus explicit `!important` ink colors on interactive button classes (`.qa-btn`, `.qa-qtxt`, `.mode-btn`, `.ctrl-btn`).
   - In fullscreen mode (`#deckRoot:fullscreen`), switch the outer chrome `.page-ind` to light text `#f3eee4` so it remains legible on `#141210`.
3. **CSS Grid blowout shield**:
   - Every Grid / Flex card that may hold code snippets, JSON manifests, file paths, or URLs MUST set `min-width: 0; overflow-wrap: anywhere;`.
   - Always pretty-print JSON across multiple short lines instead of one unbreakable string.
- **Slide height budget (`720px` total)**:
  - Top padding + header (`.s-head`): `~105px`
  - Bottom footer (`.s-foot`): `~34px`
  - Available `.s-body` height: `~530–536px` (leave at least `16px` breathing margin).
  - **Balance unequal left/right columns**: Because `.ba-grid` stretches both columns to equal height, a sparse column will leave an awkward vertical void at the bottom. Use `justify-content: space-between` on `.ba-body`, or add a compact takeaway/code card at the bottom to anchor visual weight.
  - **Alternate layouts across consecutive slides**: Avoid repeating identical "4 cards left + 4 boxes right" layouts back-to-back. Mix topology diagrams, sequence diagrams, 3-column matrices, terminal/phone UI mocks, and before/after toggles.

---

## 3. Rough.js & GSAP Motion Recipes

The starter template (`assets/starter-deck.html`) provides these verified helpers:

- `drawSlideRule(slide, tl)`: Draws the sketchy horizontal divider line under every slide header (`roughness: 1.2`, `0.55s`).
- `ensureHandFrame(el, tl, at)`: Wraps any `.r-card[data-rc="#hex"]` in a crisp hand-drawn Rough.js rounded border (`hachure` or clean stroke) using its live `offsetWidth × offsetHeight`.
- `drawRough(tl, svgGroup, start, dur, stagger)`: Animates every `<path>` inside a Rough.js SVG group via `strokeDashoffset` so lines look genuinely sketched in real time.
- `roughRect(rc, x, y, w, h, radius, opts)`: Draws a sketchy rounded rectangle with optional light diagonal `hachure` fill (`fillWeight: 0.7`, `hachureGap: 10`).
- `roughArrow(rc, svg, x1, y1, cx, cy, x2, y2, color, tl, at, dur)`: Draws a curved hand-drawn connector + arrowhead that animates along its stroke.
- `drawMidArrow(svgId, color, label, tl, at)`: Draws the center transition arrow between Left (Before / System A) and Right (After / System B).
- `pop(tl, el, at, dur)`: Smooth physical entrance (`opacity: 0 -> 1`, gentle `y` ease `power2.out`).
- `drawWave(svg, color, width, tl)`: Draws a delicate hand-sketched wave underline matched directly to the title width.
- `drawTerminalWindow(rc, svg, x, y, w, h, title, tl, at)`: Renders a clean ivory terminal mockup with 3 Morandi ring buttons and crisp monospace header.
- `typeText(tl, textEl, fullStr, startAt, dur)` & `attachSpinner(textEl, label)`: Real typewriter input and Braille spinner (`⠋⠙⠹⠸⠼⠴⠦⠧`) for Time-as-Visual realism.
- `cueSub(tl, at, text)`: Syncs the optional bottom subtitle capsule to exact timeline moments.
- `SLIDE_ANIMATIONS[slideId](slide, step, tl)`: Register per-slide animations keyed by each `<section class="slide" data-slide-id="...">` instead of numeric slide indices, so inserting or reordering slides never misroutes animations.
- `addWrappedTxt(svg, x, y, text, maxChars, opt)`: Wraps long Chinese/English SVG labels cleanly across multiple `<tspan>` lines inside hand-drawn boxes.
- `window.__API__.finishAnimations()`: Immediately flushes active GSAP timelines to `progress(1)` so `audit-deck.mjs` always captures true final-state screenshots.

Pacing rules:
- Keep motion calm and legible (`0.55s–1.1s` per element, `0.10s–0.18s` stagger) — never snappy jittery flashes.
- **Avoid Y-reset trap**: When animating SVG `<g>` elements that already carry a vertical `transform` or pre-positioned Y coordinate, animate `opacity` (or relative `y: '+=0'` from `y: '+=10'`) instead of resetting `y: 0`.
- **Sync arrow state**: When a node becomes disabled/revoked/filtered in a later step, dim its incoming/outgoing connector arrows at the same timestamp.
- **Presenter clicker compatibility**: Every interactive state switch (such as Architecture `Before -> After` or `System A -> System B`) must be reachable via `nextStep()` (`Space` / `ArrowRight`), not only mouse clicks.

---

## 4. Six High-Value Slide Patterns

1. **Cover (2×2 Agenda + Emblem)** — `data-auto="true"`: Left 68% title + 2×2 agenda cards; Right 32% custom Rough.js emblem drawn stroke-by-stroke.
2. **Metrics & Trend Chart** — `data-auto="true"`: Top 4 KPI cards with smooth count-up; Center full-width Rough.js line/bar chart; Bottom 3 takeaway cards. Auto-plays completely on entry.
3. **Distribution / Mind Map** — `data-auto="true"`: Central node fanning out curved Rough.js branches to left & right grouped pill containers. Title describes the topic (e.g., `问题分布` / `能力全景`), never literally "思维导图".
4. **Left vs Right Interactive Prototype (`ba-grid`)** — `data-max-step="2"` or `"3"`:
   - Left (`40–44%`): Current state or System A (e.g., terminal error, single-select dropdown, phone mock, sync bottleneck).
   - Center (`56px`): Hand-drawn transition/comparison arrow (`drawMidArrow`).
   - Right (`52–56%`): Upgraded state or System B (interactive UI mock, capsule pills, approval card, event pipeline, layered architecture).
5. **Symmetric 3-Column Roadmap / Comparison Matrix** — `data-max-step="3"`: Top timeline arrow + 3 equal columns (e.g., 3×3 or 3×4 cards), ensuring every card title fits on a single line without orphan characters.
6. **Interactive Q&A Ending Slide** — `data-auto="true"`: 4×2 button grid (`1–8` shortcuts) + hand-drawn answer box backed by `qaData` (editable in `E` mode).

---

## 5. Concrete Artifact Translation Playbook (Anti-Wireframe-Summary)

**Core diagnosis**: LLMs default to "summarizing concepts inside 3–4 hand-drawn boxes (`r-card`) + connecting arrows." Even with Rough.js borders, that is still a static bullet summary, not visual explanation.

**Translation rule**: Map every abstract mechanism onto a **tangible object + physical motion**:

| Abstract Mechanism | Bad (Wireframe Text Summary) | Good (Concrete Moving Artifact) |
|---|---|---|
| Message handoff / queuing | Box saying "Supports FIFO message queue" | Realistic chat window: message hits red `409` wall on left; right side slides into "Pending Queue" above input, then physically flies into chat stream when Run #1 bar turns green |
| Permission / rule filtering | 3 stacked boxes: Source → Gate → Eval | 3 event cards fly in: unauthorized card **hits red gate and bounces back** with `✕`; authorized card glides through and gets a **stamped `MANDATE` seal**; follow-up zooms along bottom green bypass lane |
| Async offload / timeout | Bullet: "Moves slow shell jobs to background after 5s" | Progress bar hits `5s` mark → command chip **physically detaches and drops into lower "Background Job Tray"**, lighting up "Main Thread Free" badge |
| Priority scheduling | Card: "Human messages get +1 dedicated slot" | Full 2/2 worker rack: CI event stays in `Queued` box while gold human card **jumps into side `+1 VIP Slot`** |
| Session handoff / rerouting | Text: "Updates routing table on session switch" | Context bar rises to `60%` red → old dashed cable dims out, **new green cable connects to fresh window**, router label flips from `#A` to `#B` |
| Budget cap / circuit breaker | List of 4 numerical caps | Animated meter bars hit `12/12` red → **physical red breaker lever rotates downward (`⚡ Tripped`)** and pops up an escalation card |
| Bidirectional feature trade-offs | 3-column text comparison | **Dual counter-moving conveyor belts** sliding concrete module blocks from System A to System B and vice versa |

**Anti-overlap landing rule**: When animating moving artifacts (`x/y` tweens for envelopes, cards, stamps, levers), always verify their **final resting coordinates** sit in a dedicated lane/slot and never cover underlying node titles — check via `audit-deck.mjs` final-state screenshots.
