# Design & Motion Specification

Table of Contents:
1. Shared Layout & Embedded-Host Guardrails
2. Rough.js & GSAP Motion Helpers
3. Pacing & Timeline Safety Rules
4. Concrete Artifact Translation Playbook (Anti-Wireframe-Summary)

> For per-preset visual tokens, surfaces, and signature page structures (`editorial` vs `mechanism` vs `keynote`), read `references/styles-catalog.md`.

---

## 1. Shared Layout & Embedded-Host Guardrails

All three style templates (`assets/templates/editorial.html`, `mechanism.html`, `keynote.html`) enforce these non-negotiable layout protections:

1. **Fixed 1280×720 coordinate stage, proportionally scaled**:
   - `.stage-frame` uses `width: 100%; aspect-ratio: 16 / 9; overflow: hidden;`.
   - `.stage-canvas` stays fixed at `1280px × 720px` and scales via `transform: scale(w / 1280)` inside `ResizeObserver`.
   - **NEVER use `100vh` anywhere in CSS or inline styles** — it breaks embedded iframe previews and non-16:9 panels.
2. **Dark-host contrast shield**:
   - Host viewers (IDEs, chat panels) frequently inject `--foreground: #ffffff; --background: #141414;`.
   - Lock `.stage-frame { color: var(--ink); }` and `.stage-frame button { color: ...; }` plus explicit `!important` ink colors on `.qa-btn`, `.qa-qtxt`, and `.ctrl-btn`.
   - In fullscreen (`#deckRoot:fullscreen`), switch `.page-ind` to light text so it stays readable on dark backdrops.
3. **CSS Grid blowout shield**:
   - Put `min-width: 0; overflow-wrap: anywhere;` on every Grid/Flex child that can hold code, JSON, paths, or long identifiers.
   - Format JSON snippets across multiple short lines instead of one unbreakable string.
4. **Height budget (`720px` total)**:
   - Reserve ~95–110px for header, ~28–34px for footer, leaving ~530px for `.s-body` (with ≥16px breathing margin).
   - Keep `.sub-capsule` positioned at `bottom: 54–60px` so it never collides with `.s-foot`.
   - In dual-column layouts (`.ba-grid` / `.ba-split`), use `justify-content: space-between` or a bottom takeaway bar inside `.ba-body` so unequal columns never leave an awkward empty bottom void.

---

## 2. Rough.js & GSAP Motion Helpers

Verified primitives shipped inside the templates:

- `SLIDE_ANIMATIONS[slideId](slide, step, tl)`: Slide animation registry keyed by `<section class="slide" data-slide-id="...">`. Always add/reorder slides by `data-slide-id`, never by numeric slide index.
- `drawRough(tl, svgGroup, start, dur, stagger)`: Animates every `<path>` / line inside a Rough.js SVG group via `strokeDashoffset` for authentic stroke-by-stroke sketching.
- `roughRect(rc, x, y, w, h, radius, opts)`: Draws sketchy rounded rectangles (`solid` or `hachure` fill).
- `roughArrow(rc, svg, x1, y1, cx, cy, x2, y2, color, tl, at, dur)`: Draws curved hand-sketched arrows with animated arrowheads.
- `drawWave(svg, color, width, tl)` (`editorial`): Draws a title-width sketchy terracotta/accent wave underline.
- `drawTerminalWindow(rc, svg, x, y, w, h, title, tl, at)`, `typeText(tl, textEl, str, at, dur)`, `attachSpinner(textEl, prefix)` (`editorial`): Real ivory terminal window with typewriter commands and Braille spinner.
- `drawSlideRule(slide, tl)`, `ensureHandFrame(card, tl, at)`, `drawMidArrow(svgId, color, label, tl, at)`, `animateCounters(slide, tl)` (`mechanism` / `keynote`): Sketchy header dividers, dynamic Rough.js borders on `.r-card`, center transition arrows, and smooth KPI counters.
- `cueSub(tl, at, text)`: Synchronizes the toggleable bottom subtitle capsule with timeline beats across all three templates.
- `window.__API__.finishAnimations()`: Immediately flushes active GSAP timelines to `progress(1)` and reveals `[data-step]` elements so `audit-deck.mjs` always inspects true final states.

---

## 3. Pacing & Timeline Safety Rules

- **Calm, legible cadence**: `0.45s–0.95s` per element, `0.12s–0.20s` stagger — avoid snappy jittery flashes.
- **Avoid the Y-reset trap**: When animating an SVG `<g>` that already holds an explicit `y` position via `gsap.set(g, { x, y })`, animate `opacity` or target `y` explicitly instead of calling `riseIn` (which resets `y: 0`).
- **Sync disabled states**: When a node or route is invalidated/disconnected in Step 2 (e.g., old session route during `Session Handoff`), dim its connector line at the exact same timestamp.
- **Presenter clicker parity**: Every interactive transition (`Before -> After`, `Step 1 -> Step 2 -> Step 3`) must advance cleanly via `nextStep()` (`Space` / `ArrowRight`), not require mouse clicks.
- **Anti-overlap landing check**: Whenever an element translates along `x/y` (envelopes, event cards, job chips, stamps), verify its final coordinates rest inside a dedicated clear lane and never cover underlying titles or labels.

---

## 4. Concrete Artifact Translation Playbook (Anti-Wireframe-Summary)

LLMs default to stacking 3–4 hand-drawn boxes (`.r-card`) with bullet text and fade-in. Even with Rough.js borders, that is a static outline, not a motion explanation. Map every engineering mechanism onto a **tangible runtime artifact + observable state change**:

| Engineering Mechanism | Weak (Static Wireframe Summary) | Strong (Concrete Runtime Motion) |
|---|---|---|
| Concurrent message queuing | Card stating "FIFO queue avoids 409" | Chat UI: left side shows red `409 Conflict`; right side places follow-up message in `Pending Queue` above composer, then transitions it into stream when Run #1 completes |
| Deterministic admission (`Gate` + `Eval`) | 3 stacked boxes: Source → Gate → Eval | Event cards move along a track: unauthorized event **hits red `Gate` (0-Token) and rebounds with `✕`**; authorized request passes to `Eval` and receives a **stamped `MANDATE ✓` credential**; same-thread follow-up glides along bottom green `Subscription` bypass |
| Timeout async offload (`5s` shell threshold) | Bullet: "Offloads slow shell jobs after 5s" | Real terminal runs `pnpm test`, bottom stopwatch bar ticks `0.0s -> 5.0s` → job chip **detaches into lower `Background Shell Job` tray**, main session status flips green (`主线程已释放`) |
| Priority scheduling (`+1` human slot) | Text: "Human messages bypass full queue" | Regular `2/2` worker pool full: CI event remains in `Queued` box while human message **routes directly into dedicated `+1` priority slot** |
| `Session Handoff` & dynamic routing | Text: "Updates routes.json at 60%" | Context usage bar fills to `60%` red → new session window `#B` initializes, old route line to `#A` dims out, **green route line connects `routes.json` to `#B`** |
| `Budget Guard` circuit breaker | List of 4 numeric limits | Counter bars hit `2/2`, `3/3`, `12/12` → **breaker indicator flips to `Tripped`**, blocking auto-dispatch and surfacing structured `Needs you` decision card |
| Transactional `Outbox` ordering | Text: "Ensures ordered delivery" | SQLite `COMMIT` triggers `Outbox` track: when Msg #1 retries on transient error, **red ordering gate holds Msg #2 behind #1**, lifting only after #1 confirms delivery |
