# Design & Motion Specification

Table of Contents:
1. Shared Layout & Embedded-Host Guardrails
2. Rough.js & GSAP Motion Helpers
3. Playback Speed, Pause, Auto-Play & Custom Dwell Rules
4. Concrete Artifact Translation Playbook (Multi-Domain, Anti-Wireframe-Summary)

> For visual surface palettes see `references/styles-catalog.md`; for freeform slide layouts & closing patterns see `references/layout-patterns.md`.

---

## 1. Shared Layout & Embedded-Host Guardrails

All three visual scaffolds (`assets/templates/editorial.html`, `mechanism.html`, `keynote.html`) enforce these non-negotiable layout protections:

1. **Fixed 1280×720 coordinate stage, proportionally scaled**:
   - `.stage-frame` uses `width: 100%; aspect-ratio: 16 / 9; overflow: hidden;`.
   - `.stage-canvas` stays fixed at `1280px × 720px` and scales via `transform: scale(w / 1280)` inside `ResizeObserver`.
   - **NEVER use `100vh` anywhere in CSS or inline styles** — it breaks embedded iframe previews and non-16:9 panels.
2. **Dark-host contrast shield**:
   - Host viewers (IDEs, chat panels) frequently inject `--foreground: #ffffff; --background: #141414;`.
   - Lock `.stage-frame { color: var(--ink); }` and `.stage-frame button { color: ...; }` plus explicit `!important` ink colors on `.qa-btn`, `[data-deck-item]`, `.qa-qtxt`, and `.ctrl-btn`.
   - In fullscreen (`#deckRoot:fullscreen`), switch `.page-ind` to light text so it stays readable on dark backdrops.
3. **CSS Grid blowout shield**:
   - Put `min-width: 0; overflow-wrap: anywhere;` on every Grid/Flex child that can hold text, code, JSON, paths, or long identifiers.
   - Format code/JSON snippets across multiple short lines instead of one unbreakable string.
4. **Height budget (`720px` total)**:
   - Reserve ~95–110px for header, ~28–34px for footer, leaving ~530px for `.s-body` (with ≥16px breathing margin).
   - Keep `.sub-capsule` positioned at `bottom: 54px` (`padding: 6px 18px; font-size: 15.5px; white-space: normal; max-width: 920px;`) so it sits cleanly above `.s-foot` (`bottom: 30–52px`) without overlapping footer copy, and hide empty capsules (`padding: 0; visibility: hidden;`) to avoid transition dot flashes.
   - In dual-column layouts (`.ba-grid` / `.ba-split`), use `justify-content: space-between` or a bottom takeaway bar inside `.ba-body` so unequal columns never leave an awkward empty bottom void.
5. **SVG safe zone, physical split & anti-collision law (auto-gated by `audit-deck.mjs`)**:
   - **Cover & Outro structure**: Slide 1 MUST be a dedicated Cover Title Slide (centered hero `<h1>` via `.ed-cover-hero` or bold cover grid — never an inner-page eyebrow layout that jumps straight into body data, and immediately visible on Frame 0 for clean video thumbnails). Closing quote/outro slides omit the repeated top-left `.ed-head` eyebrow so titles never render twice.
   - **Physical map + note split & clear text lanes**: When pairing a map/diagram with explanation cards, use `.ed-map-split` (CSS Grid: left `.ed-map-pane` with `overflow: hidden` + right `.ed-side-pane`). On full-width panorama maps, place summary copy inside an opaque paper card or a mountain-free clear corner — never over background peaks or routes. Stage `<svg> text` gets a paper-colored halo stroke (`paint-order: stroke fill`), and `audit-deck.mjs` blocks stroked routes/arrows crossing through label cores (`svgPathTextCollisions`).
   - **Rich cartographic & sandbox visual floor (anti-minimalist degradation)**: Never degrade maps, campaigns, or geography decks into bare 1px river lines, empty circles representing units, and sparse `^` carets. Always compose with the built-in helpers:
     - **Waterways**: `drawRiver(rc, svg, d, opt, tl)` (two-layer watercolor wash + sketched ink current);
     - **Terrain**: `drawMountains(rc, svg, peaks, opt)` (clustered hand-sketched ridge triangles with `hachure` shadow slopes);
     - **Units & markers**: `drawFlag(rc, svg, x, y, opt, tl)` (waving faction flags with star/dot emblems) and `drawLocationPin(rc, svg, x, y, label, opt)` (town/crossing pins); keep `drawFlag` tracking active main forces across every maneuver slide (not only on Slide 1/overview), and NEVER delete place/crossing labels into nameless black dots to dodge overlap checks — adjust label direction or use `.ed-map-split` instead;
     - **Inline header legend, readable font floor & bottom subtitle buffer**: Put a compact color legend right inside `.ed-meta` via `.ed-legend` (e.g., `红军` / `国民党军`, locking each faction — both arrows AND text labels — to its semantic color token across every slide). Keep map place names `>= 14px` and secondary labels `>= 13px` (never `10–12px` micro-text that blurs in video). When subtitles are ON, keep bottom step bars/cards above `bottom: 92px` (gated by `audit-deck.mjs` `subtitleCollisions`). Represent status zones with closed dashed rings or labeled pins — never an unlabeled single-sided open arc.
   - **Margins & subtitle lane**: Keep every `<svg> <text>` inside `x ∈ [28, viewBoxW - 28]` and inside the **top 80% of the SVG height** when subtitles are ON (`bottom: 52–90px`, `x ∈ [220, 1060]`). On multi-step SVGs, give each step disjoint coordinate lanes or fade out superseded labels first.
   - **Single-path continuous curves**: Draw rivers and long maneuver arcs as one continuous SVG path rather than stitching two segments with sharp kinks.

---

## 2. Rough.js & GSAP Motion Helpers

Verified primitives shipped inside the templates:

- `SLIDE_ANIMATIONS[slideId](slide, step, tl)`: Slide animation registry keyed by `<section class="slide" data-slide-id="...">`. Always add/reorder slides by `data-slide-id`, never by numeric slide index.
- `makeTl()`: Creates a GSAP timeline automatically bound to the current runtime `animSpeed` (`timeScale`) and `isPaused` state. **Always create animations inside the provided `tl` (or via `makeTl()`), never call raw `gsap.timeline()` directly**, so runtime speed adjustment and pause/resume stay 100% synchronized.
- `drawRough(tl, svgGroup, start, dur, stagger)`: Animates every `<path>` / line inside a Rough.js SVG group via `strokeDashoffset` for authentic stroke-by-stroke sketching.
- `roughRect(rc, x, y, w, h, radius, opts)`: Draws sketchy rounded rectangles (`solid` or `hachure` fill).
- `roughArrow(rc, svg, x1, y1, cx, cy, x2, y2, color, tl, at, dur)`: Draws curved hand-sketched arrows with animated arrowheads.
- `drawWave(svg, color, width, tl)` (`editorial`): Draws a title-width sketchy wave underline.
- `drawTerminalWindow`, `typeText`, `attachSpinner` (`editorial`): Ivory terminal window with typewriter commands and speed/pause-aware Braille spinner.
- `drawRiver`, `drawMountains`, `drawFlag`, `drawLocationPin` (all presets): Built-in high-craft cartographic & sandbox primitives — two-layer watercolor rivers, hachure-shaded mountain ranges, faction flags (`emblem: 'star'|'dot'|'none'`) with labels, and offset town/crossing pins (`>= 14px` legible labels).
- `drawSlideRule`, `ensureHandFrame`, `drawMidArrow`, `animateCounters` (`mechanism` / `keynote`): Sketchy header dividers, dynamic Rough.js card borders, center transition arrows, and smooth KPI counters.
- `cueSub(tl, at, text)`: Synchronizes the toggleable bottom subtitle capsule with timeline beats across all three templates.

---

## 3. Playback Speed, Pause, Auto-Play & Custom Dwell Rules

1. **Speed-aware CSS & JS**:
   - All templates expose `--anim-speed` on `.deck-root`. If you add custom CSS transitions, express durations as `calc(0.45s / var(--anim-speed, 1))` so they scale seamlessly when users press `[` / `]` or click `速度 1x`.
   - Avoid unguarded `setTimeout` / `setInterval` inside slide animations; use `tl.call(..., null, at)` on the GSAP timeline so pausing (`P`) and speed changes (`0.5x–2x`) stay exact.
2. **Calm baseline cadence (at `1x`)**:
   - `0.5s–1.0s` per primary stroke/element, `0.14s–0.22s` stagger — smooth and unhurried, never jittery flashes.
3. **Avoid the Y-reset trap**:
   - When animating an SVG `<g>` that already holds an explicit `y` position via `gsap.set(g, { x, y })`, animate `opacity` or target `y` explicitly instead of calling `riseIn` (which resets `y: 0`).
4. **Sync disabled states & anti-overlap landing**:
   - When an old route/unit/node is invalidated in Step 2, dim it at the exact same timestamp.
   - Verify moving elements rest inside a dedicated clear lane and never cover underlying titles or labels.
5. **Presenter clicker & auto-play parity**:
   - Every progression step must advance via `nextStep()` (`Space` / `ArrowRight`), never requiring mouse hover.
   - For interactive tab/card-switch slides, tag triggers with `data-deck-item="0..N"` and the display area with `data-deck-item-panel` so both HTML auto-play (`A`) and `record-deck-video.mjs` walk through every item automatically with full reading time.
   - For high-visual / low-text slides (e.g., an intricate map or diagram where character count underestimates viewing time), set `data-dwell="6500"` (or `data-dwell-step-1="5000"`) on `<section class="slide">`.
6. **One-beat-one-meaning voiceover parity (no cross-beat spoilers)**:
   - On multi-step slides (`data-max-step="N"`), `data-narration-step-k` must speak ONLY about what becomes visible on step `k` — never preview step `k+1`'s bullet or reveal in step `k`'s narration, or visuals and spoken subtitles will drift out of sync by half a beat.

---

## 4. Concrete Artifact Translation Playbook (Multi-Domain, Anti-Wireframe-Summary)

LLMs default to stacking 3–4 boxed bullet cards with fade-in. Map the core mechanism or narrative turning point onto a **tangible visual object + observable state change**:

| Topic / Mechanism | Weak (Static Wireframe Summary) | Strong (Concrete Visual Motion) |
|---|---|---|
| **History / Campaign Maneuver** (e.g., Four Crossings of Chishui) | 4 bullet cards listing dates & places | Hand-drawn river & mountain basin map: red force arrow crosses westward → encounters encirclement ring → pivots east across Chishui → feints south while main force crosses fourth time to break out |
| **Historical / Business Timeline** | Vertical bullet list of years | Sketchy horizontal river/track: each step illuminates one milestone pin, draws causal tension arrow to the next turning point, and updates a compact status counter |
| **Concurrent Message Queuing** | Card stating "FIFO queue avoids 409" | Chat UI: left side shows red `409 Conflict`; right side places follow-up message in `Pending Queue` above composer, then smoothly drains it into stream after Run #1 completes |
| **Deterministic Admission (`Gate` + `Eval`)** | 3 stacked boxes: Source → Gate → Eval | Event cards glide along a track: unauthorized event **hits red `Gate` (0-Token) and rebounds with `✕`**; authorized request passes to `Eval` and receives a **stamped `MANDATE ✓`** |
| **Timeout Async Offload (`5s` threshold)** | Bullet: "Offloads slow commands after 5s" | Terminal runs `pnpm test`, stopwatch bar fills `0.0s -> 5.0s` → job chip **detaches into lower `Background Job` tray**, main thread flips green (`主线程已释放`) |
| **`Session Handoff` & Routing** | Text: "Updates routes.json at 60%" | Context usage bar fills to `60%` → new session `#B` initializes, old connector to `#A` dims out, **green route snaps from `routes.json` to `#B`** |
| **Scientific / Economic Feedback Loop** | 3 text boxes explaining supply & demand | Hand-drawn balance scale or supply-demand curves shifting step by step, highlighting the new equilibrium point with live numeric delta |
