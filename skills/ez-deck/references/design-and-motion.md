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

1. **Fixed 1280×720 coordinate stage, true fullscreen & mobile responsive**:
   - `.stage-frame` uses `width: 100%; aspect-ratio: 16 / 9; overflow: hidden;` normally, and dynamically fills `min(availW, availH * 16/9)` edge-to-edge in fullscreen (native `:fullscreen` or iOS/iframe `.is-pseudo-fullscreen` fallback) with an auto-hiding dark-glass floating toolbar.
   - `.stage-canvas` stays fixed at `1280px × 720px` and scales via `transform: scale(w / 1280)` inside `ResizeObserver` — `#subCapsule` lives inside `.stage-canvas` so captions scale proportionally across phones, narrow preview panes, 1080p video, and 4K fullscreen.
   - Mobile (`<= 768px`) collapses secondary buttons into a 3×3 `⋯ 更多` drawer, turns `.toc-mask` into a full-viewport 2-column sheet, supports touch swipe + tap-to-navigate, and moves captions below the stage (`.mobile-sub-bar`) on portrait phones (`<= 640px`).
   - **NEVER use `100vh` anywhere in CSS or inline styles** — it breaks embedded iframe previews and non-16:9 panels.
2. **Dark-host contrast shield**:
   - Host viewers (IDEs, chat panels) frequently inject `--foreground: #ffffff; --background: #141414;`.
   - Lock `.stage-frame { color: var(--ink); }` and `.stage-frame button { color: ...; }` plus explicit `!important` ink colors on `.qa-btn`, `[data-deck-item]`, `.qa-qtxt`, and `.ctrl-btn`.
   - In fullscreen (`#deckRoot:fullscreen` / `.is-pseudo-fullscreen`), the floating `.deck-bar` uses a dark translucent glass backdrop with crisp light text across all `--theme` skins (never white-on-light).
3. **CSS Grid blowout shield**:
   - Put `min-width: 0; overflow-wrap: anywhere;` on every Grid/Flex child that can hold text, code, JSON, paths, or long identifiers.
   - Format code/JSON snippets across multiple short lines instead of one unbreakable string.
4. **Height budget (`720px` total) & compact non-blocking subtitles**:
   - Reserve ~95–110px for header, ~22–30px for footer (`.slide` bottom padding `14px`), leaving ~540px for `.s-body` (with ≥16px breathing margin).
   - Subtitles default to **OFF** (`subtitles: false`) across all styles. When toggled ON (`C` key), `.sub-capsule` renders as a compact `13px` translucent pill inside `.stage-canvas` at `bottom: 40px` (`bottom: 16px` under `--chrome none`; `padding: 4px 14px; max-width: 820px;`) and `.deck-root.subtitles-on .s-body:not(.no-sub-pad)` automatically adds `padding-bottom: 48px` while `.s-body > svg { max-height: 100%; }` keeps stage SVGs flexible so captions NEVER cover slide content or `.s-foot`. Always use flexible `height: 100%; max-height: ...` on solo stage `<svg>`, and `flex: 1 1 0; min-height: 0; width: 100%;` when stacking an `<svg>` above a bottom takeaway card inside `.s-body`.
   - Wrap interactive shortcut hints in `<span class="hint-interactive">` so `record-deck-video.mjs` (`.deck-root.is-recording`) hides keyboard hints from exported MP4 frames. For commercial ads or full-bleed short films, pass `--chrome none` to hide `.top-progress` and `.s-foot`.
   - In dual-column layouts (`.ba-grid` / `.ba-split`), use `justify-content: space-between` or a bottom takeaway bar inside `.ba-body` so unequal columns never leave an awkward empty bottom void.
5. **SVG safe zone, scoped `.svg-halo`, physical split & anti-collision law (auto-gated by `audit-deck.mjs`)**:
   - **Cover & Outro structure**: Slide 1 MUST be a dedicated Cover Title Slide (visible `<h1>` immediately on Frame 0). Closing quote/outro slides omit the repeated top-left `.ed-head` eyebrow so titles never render twice.
   - **Scoped text halo (NO global yellow outline pollution)**: Templates no longer apply a blanket 4px paper stroke to every `<svg> text`. Only apply `.svg-halo` (or `{ halo: true }` in `addTxt`/`addWrappedTxt`) to labels sitting directly over map rivers, mountains, or route strokes (`drawRiver`, `drawFlag`, `drawLocationPin` apply it automatically). Never add paper halo strokes onto white cards, UI windows, or dark color blocks.
   - **Physical map + note split & clear text lanes**: Pair maps/diagrams with notes using `.ed-map-split`. `audit-deck.mjs` checks every step (`1..maxStep`), blocks stroked multi-segment Rough.js routes crossing labels (`svgPathTextCollisions`), AND blocks solid dots/flags/badges colliding with text cores (`svgShapeTextCollisions`).
   - **Rich cartographic & sandbox visual floor (anti-minimalist degradation)**: Never degrade maps, campaigns, or geography decks into bare 1px river lines, empty circles, or `^` carets. Always compose with `drawRiver`, `drawMountains`, `drawFlag` (keep protagonist/main forces flagged across every maneuver slide), `drawLocationPin` (`>= 14px` place names; NEVER delete labels into nameless dots), and inline `.ed-legend` in `.ed-meta`.
   - **Margins, font floor & subtitle lane**: Keep SVG `<text>` inside `x ∈ [28, viewBoxW - 28]`, keep body/diagram text `>= 12px` (map place names `>= 14px`, secondary `>= 13px`; `audit-deck.mjs` flags `< 11.2px`), and keep content flexible above `bottom: 84px` when subtitles are toggled ON (compact 2-line safe zone `bottom: 40–84px` gated by `audit-deck.mjs` `subtitleCollisions`, even when subtitles default OFF).
   - **Single-path continuous curves**: Draw rivers and long maneuver arcs as one continuous SVG path rather than stitching two segments with sharp kinks.

---

## 2. One-Page Helper & Cross-Domain Motion Primitives Cheat Sheet

> All helpers below live in `assets/vendor/deck-runtime.js` (also injected as globals and passed as the 4th argument `h` of `SLIDE_ANIMATIONS[slideId](slide, step, tl, h)`). **Do NOT waste tool calls reading `deck-runtime.js` source — use these exact signatures.**

### 2.1 Core & Idempotent Multi-Step Helpers (Anti-Spoiler & Anti-Flash)
- **`SLIDE_ANIMATIONS[slideId](slide, step, tl, h)`** & **`makeTl()`**: Always attach animations to `tl` (or `makeTl()`). **NEVER call bare `gsap.to/from/fromTo/timeline()`** — detached tweens break pause/speed and trigger `detachedGsapWarnings`.
- **Native SVG `[data-step="k"]` & `[data-step-only="k"]`**: Put `data-step="2"` directly on `<g data-step="2">` inside SVG (not just HTML!) so later-step elements stay hidden until `step >= 2` without custom `data-b` hacks. Use `data-step-only="2"` for overlays/callouts that appear ONLY on step 2 and hide automatically on step 3.
- **`revealOnce(tl, target, at, { dur, dy, stagger })`**: Idempotent entrance — plays fade/rise on first reveal and stays locked visible (`data-ez-shown="1"`) on later steps so existing cards/windows NEVER flash blank when advancing to step 3.
- **`stepSwap(tl, outTarget, inTarget, at, dur)`**: Cleanly fades out an older state/overlay and reveals the replacement without overlap.
- **`dimEl(tl, target, at, toOpacity=0.28)`**: Softly dims superseded routes or previous nodes in sync with the new reveal.
- **`drawRough(tl, g, start, dur, stag)`**: Stroke-by-stroke Rough.js sketch animation (automatically restores `opacity: 1` at `start` if `g` began at `opacity: 0`).
- **`elSvg(tag, attrs, parent)`** / **`fadeIn(tl, el, at, dur)`** / **`riseIn(tl, el, at, dur)`** / **`setSub(text)`** / **`cueSub(tl, at, text)`**.
- **`roughRect(rc, x, y, w, h, r, opts)`** / **`roughArrow(rc, svg, x1, y1, cx, cy, x2, y2, color, tl, at, dur)`** / **`addTxt(svg, x, y, txt, { anchor, size, weight, fill, mono, hand, halo })`** / **`addWrappedTxt(svg, x, y, txt, maxChars, opt)`**.
- **Theme-aware palette (`h.palette`)**: Access `{ dark, paper, card, ink, ink2, ink3, line, accent, accent2, blue, green, red, amber }` via `h.palette` so custom SVG drawings automatically stay high-contrast across all `--theme` skins (especially `noir` studio dark mode).

### 2.2 Built-In Cross-Domain Primitives (Use Instead of Static Wireframe Cards!)

| Domain | Helper Signature | What It Builds & Protects |
|---|---|---|
| **Maps & History** | `drawRiver(rc, svg, d, opt, tl, at, dur)` · `drawMountains(rc, svg, peaks, opt)` · `drawFlag(rc, svg, x, y, opt, tl, at)` · `drawLocationPin(rc, svg, x, y, label, opt)` | Two-layer watercolor rivers, hachure ridges, waving faction flags, offset pins (auto-apply scoped `.svg-halo` to map labels) |
| **Tech Architecture & Protocols** | `animatePacketFlow(rc, svg, d, { color, label, labelWidth, count, dashed, mono }, tl, at, dur)` | Animated message/packet capsule (CJK-aware capsule width) gliding along an arbitrary SVG path with directional arrowhead |
| **System Views & Boundaries** | `drawContextPanel(rc, svg, x, y, w, h, { title, badge, prompt, items: [{ label, meta, state, tag }], tone }, tl, at)` · `drawPayloadCard(rc, svg, x, y, w, h, { title, badge, tone, rows: [{ key, value, state, tag }], footer }, tl, at)` · `drawGateBarrier(rc, svg, x, y, span, { orientation, status, label, sub }, tl, at)` | Concrete runtime carriers instead of bare text boxes: agent/process visible panel (`active`/`pinned`/`hidden`/`blocked` rows returning `itemAnchors`), structured request/schema/token payload cards (`ok`/`warn`/`error` field highlights), and physical permission/sandbox barriers (`block`/`allow`/`guard`) |
| **Logs / WAL / Buffers** | `const track = createAppendTrack(rc, svg, x, y, w, h, { slots, title })` → `track.append(i, lbl, opt, tl, at)` · `track.movePointer(name, i, opt, tl, at)` · `track.truncate(fromIdx, tl, at)` | Sequential append-only log track with animated frame appends, moving read/write pointers, and checkpoint truncation |
| **Bounded Queues & Backpressure** | `const q = createBoundedQueue(rc, svg, x, y, w, h, { capacity, slots, title })` → `q.setState(count, label, tl, at)` | Single-source-of-truth queue: numeric `count/capacity`, lit slots, and warning/full colors stay locked together |
| **Product UI & Launch** | `drawAppWindow(rc, svg, x, y, w, h, { title, badge, sidebarW }, tl, at)` · `drawNotificationCard(rc, svg, x, y, w, h, { tone, title, body, meta, action }, tl, at)` · `animatePointerClick(svg, x1, y1, x2, y2, tl, at, dur)` · `drawProgressBar(rc, svg, x, y, w, h, { label, fromPct, toPct, color }, tl, at)` | Crisp keynote app windows, collision-proof notification cards (fixed icon gutter, zero dot-over-text), cursor click ripples, and single-source progress bars |
| **News & Data Infographics** | `drawTimeline(rc, svg, x, y, w, milestones, { source }, tl, at)` · `drawBarChart(rc, svg, x, y, w, h, bars, { unit, badge }, tl, at)` · `drawLineChart(rc, svg, x, y, w, h, series, { xLabels, unit, badge }, tl, at)` | Staggered anti-collision horizontal timeline (`milestone.step` native reveal), animated growing bars & multi-series line charts with built-in `示意`/source badges |
| **Commercial Ads & Hardware** | `drawHeroStat(svg, x, y, value, unit, label, { size, color, accent, underline }, tl, at)` · `const dev = drawDeviceFrame(rc, svg, x, y, w, h, { radius, bezel, screenBg }, tl, at)` | 64–108px Kinetic hero stat count-up + beveled hardware bezel returning `{ g, screenGroup, clipId, screenRect }` so screen wipes/flips stay 100% clipped |
| **Utility** | `drawWave`, `drawSlideRule`, `ensureHandFrame`, `drawMidArrow`, `animateCounters`, `drawTerminalWindow`, `typeText`, `attachSpinner` | Title underlines, rough card frames, KPI counters, and animated terminal windows |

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

## 4. Concrete Artifact Translation Playbook (Anti-Box-with-Text Law)

LLMs naturally fall into two failure modes when given dense docs: (1) stacking HTML `.r-card` grids with `data-step` fade-in, or (2) **Box-with-Text SVGs** — calling `roughRect` + `addTxt` 30–50 times to copy markdown paragraphs into rounded boxes chained by arrows. `audit-deck.mjs` now flags both via `textCardRatioWarnings` and `boxTextSoupWarnings`.

### 4.1 Three Hard Design Rules for Concrete Visual Meaning
1. **Anchor Scenario Threading**: Pick **1 concrete real request / artifact** in Step 1 (e.g., `"查订单 #1024"` or `"上传 report.xlsx"`) and run that exact specimen across slides. Show *what happens to it* (routed, skipped, rejected at a validation boundary, typed vs `any`) using plain engineering wording instead of summarizing abstract architecture nouns inside boxes or inventing dramatic metaphors.
2. **Mute-Text Test**: Mentally erase body copy inside every graphic. Can a viewer still read the spatial relationship, state change, contrast, or trajectory from the shapes, badges, positions, and arrows alone? If erasing text leaves 4 identical rectangles with arrows, **discard and redraw**.
3. **SVG Text, Container Diversity & Host-Safe Theme Tokens**: Keep stage SVG labels short (key/value pairs, concrete field names, or ≤14-char tags; avoid copying multi-sentence prose banners into SVG). Do NOT swap `roughRect` for `drawContextPanel` / `drawPayloadCard` just to stack text lists without `animatePacketFlow`, `drawGateBarrier`, charts, or physical topology (`boxTextSoupWarnings` flags container-only text walls too). For any custom HTML helper strips/cells, ALWAYS use ez-deck's own tokens (`background: var(--paper-card, #fcfaf4); border-color: var(--line); color: var(--ink);`) rather than hardcoded light fills OR generic host-colliding tokens (`--card`, `--border`, `--muted`, `--accent`, `--background`, `--foreground`). Why: inline viewers like Orca inject dark-mode `:root { --card: #161822; }` onto the host page, so referencing `--card` inside a default light paper deck turns custom strips dark-on-dark while `--paper-card` stays light in default mode and switches cleanly under `--theme noir`.

### 4.2 Side-by-Side Anti-Pattern vs Concrete Translation

| Topic / Mechanism | Weak (Box-with-Text Failure) | Strong (Concrete Visual Carrier + Motion) |
|---|---|---|
| **Coexisting Discovery Mechanisms (MCP vs Legacy Tool)** | Red prose banner ("触发痛点...") + blue box containing 4 labeled boxes (`合成 ID → 冻结上界 → 激活 → 复用`) + yellow box with 3 boxes | Left `drawContextPanel` shows AI's actual prompt (`"查订单 #1024"`) + visible tool list (`pinned` legacy `http_tool(any)` always in context vs `hidden` `Order-MCP` requiring `search_tools`); right side shows both gateway services; `animatePointerClick` shows the model directly calling the always-loaded legacy tool and skipping stronger MCP, then Step 2 unifies discovery under `search_tools` with typed `drawPayloadCard` |
| **Protocol / Upload Boundary (JSON vs Multipart + JWT Isolation)** | Two wide boxes listing steps `1. 2. 3. 4.` of Option A and Option B in prose | `drawGateBarrier` separates **Worker (Holds User JWT)** from **Sandbox (No User JWT)**; `drawPayloadCard` shows `report.xlsx` (`multipart/form-data`) rejected by `JSON.stringify`, then `animatePacketFlow` traces either a short-lived upload token (Push) or a Worker-signed internal S3 `fileUrl` (Pull) without user JWT ever entering the sandbox |
| **History / Campaign Maneuver** (e.g., Four Crossings of Chishui) | 4 bullet cards listing dates & places | Hand-drawn river & mountain basin map: red force arrow crosses westward → encounters encirclement ring → pivots east across Chishui → feints south while main force crosses fourth time to break out |
| **Historical / Business Timeline** | Vertical bullet list of years | Sketchy horizontal river/track: each step illuminates one milestone pin, draws causal tension arrow to the next turning point, and updates a compact status counter |
| **Concurrent Message Queuing** | Card stating "FIFO queue avoids 409" | Chat UI: left side shows red `409 Conflict`; right side places follow-up message in `Pending Queue` above composer, then smoothly drains it into stream after Run #1 completes |
| **Deterministic Admission (`Gate` + `Eval`)** | 3 stacked boxes: Source → Gate → Eval | Event cards glide along a track: unauthorized event **hits red `drawGateBarrier` (0-Token) and rebounds with `✕`**; authorized request passes to `Eval` and receives a **stamped `MANDATE ✓`** |
| **Timeout Async Offload (`5s` threshold)** | Bullet: "Offloads slow commands after 5s" | Terminal runs `pnpm test`, stopwatch bar fills `0.0s -> 5.0s` → job chip **detaches into lower `Background Job` tray**, main thread flips green (`主线程已释放`) |
| **`Session Handoff` & Routing** | Text: "Updates routes.json at 60%" | Context usage bar fills to `60%` → new session `#B` initializes, old connector to `#A` dims out, **green route snaps from `routes.json` to `#B`** |
| **Product Launch / Multi-Workspace UI** | 4×4 static feature grid or empty grey boxes | `drawAppWindow` splits from 1 blocked window into 3 parallel workspaces, `animatePointerClick` triggers checks, `drawNotificationCard` slides red failure / green merge alerts without dot collisions |
| **60–90s Product Ad / Hardware Demo** | PPT-style header/footer + spec sheet bullets | `--chrome none --pace fast --bgm auto --subtitles off`: 88px `drawHeroStat` hook → `drawDeviceFrame` clips a 90° rotate & e-ink wipe to `25:00` → animated heatmap & magnetic snap → clean Hero + CTA outro |
| **Tech News / Industry Evolution** | Static year list + tiny buried footnote numbers | `drawTimeline` reveals milestones step-by-step with alternating callouts, `drawLineChart` / `drawBarChart` animates inflection metrics with attached source badges, `animatePacketFlow` verifies protocol direction |
| **Scientific / Economic Feedback Loop** | 3 text boxes explaining supply & demand | Hand-drawn balance scale or supply-demand curves shifting step by step, highlighting the new equilibrium point with live numeric delta |
