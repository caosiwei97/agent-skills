# Style Presets Catalog

Choose **one** style preset per deck via `init-deck.mjs --style <preset>`. Each preset has its own independent HTML scaffold in `assets/templates/<preset>.html` while sharing the same runtime contract (`SLIDE_ANIMATIONS[slideId]`, `E` key visual editor, `C` key subtitle toggle, dark-host button contrast shield, zero `100vh`, and `audit-deck.mjs` verification).

| Preset | Template | Best For | Visual Surface & Palette | Default Subtitles | Signature Slide Patterns |
|---|---|---|---|---|---|
| **`editorial`** | `assets/templates/editorial.html` | Principle explainers, engineering tutorials, deep-dive sharing, subtitled video demos | Warm dot-grid notebook paper (`#f6f1e6` + `24px` dot grid + soft inset vignette); **≤2 Morandi accents per frame** (terracotta `#c45a3c`, amber `#c28232`, sage `#3d7a5a`, slate `#3c6e9c`); **≥55% open whitespace** | **ON** (`subtitles: true`) | Editorial eyebrow + short handwritten title (`Kaiti` / `WenKai`) with title-width sketchy wave (`drawWave`); single-focus ivory terminal (`drawTerminalWindow`), ticking stopwatch bar, gate collision/stamp, bottom frosted subtitle capsule (`cueSub`) |
| **`mechanism`** | `assets/templates/mechanism.html` | Architecture reviews, A-vs-B system comparisons, runtime mechanism deep dives | Warm ivory paper (`#f8f4ec`) with subtle dual-corner light gradients; steel blue (`#2563eb`) for System A vs warm ochre (`#b96d2d`) for System B + semantic green/red | **OFF** (`subtitles: false`) | Left 2×2 agenda + right live comparison theater cover; auto-play 4-KPI + dual-topology overview; side-by-side `.ba-grid` comparison with center transition arrow (`drawMidArrow`), `.sim-win` mock terminals, and multi-step physical animations |
| **`keynote`** | `assets/templates/keynote.html` | Product launches, quarterly planning, milestone reviews, external stakeholder demos | Warm ivory paper (`#f8f4ec`) with clean presentation hierarchy and crisp Rough.js card borders (`ensureHandFrame`) | **OFF** (`subtitles: false`) | 2×2 agenda + hand-drawn emblem cover; auto-play KPI counters + Rough.js trend chart + 3 takeaways; `.ba-split` Before-vs-After interactive UI/chat prototype; symmetric 3-column milestone roadmap (`.phase-cols`); 4×2 interactive Q&A |

---

## 1. `editorial` — Editorial Hand-Drawn Film (手账电影风)

**Init command**:
```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial [--subtitles on|off]
```

**Design rules**:
- **Single focal stage per step**: Never cram two full diagrams side-by-side in one frame. Instead, switch or evolve the central stage across Step 1 → Step 2 → Step 3 (`data-max-step="2"` or `"3"`).
- **Zero box-in-box nesting**: Place terminals, tracks, gates, and timeline bars directly on the dot-grid paper — do not wrap the entire slide body in an outer container border.
- **Short title + synced subtitles**: Keep `.ed-title` crisp (4–12 Chinese chars) with a matched `drawWave` underline. Offload explanatory narration to `cueSub(tl, at, text)` so the canvas stays calm and airy.

---

## 2. `mechanism` — Interactive Mechanism Comparison (交互机制对比风)

**Init command**:
```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style mechanism [--subtitles on|off]
```

**Design rules**:
- **Same-screen contrast (`.ba-grid`)**: Use Left = System A / Current Design vs Center = `drawMidArrow` vs Right = System B / Target Design so engineers can compare corresponding components horizontally.
- **Rich stateful motion**: Drive System A in Step 1, then reveal and animate System B in Step 2 (and follow-up edge case in Step 3) via `data-step` + `SLIDE_ANIMATIONS[slideId]`.
- **Balance column height**: Keep `.ba-body` visually balanced (`justify-content: space-between` + concise bottom takeaway strip) so neither column leaves a bottom void.

---

## 3. `keynote` — Product Launch Keynote (产品发布宣讲风)

**Init command**:
```bash
node <skill>/scripts/init-deck.mjs /path/to/deck.html --style keynote [--subtitles on|off]
```

**Design rules**:
- **Data-backed storytelling**: Auto-play overview metrics and Rough.js trend curves (`data-auto="true"`) on slide entry without requiring presenter clicks. Explicitly tag any illustrative numbers (`示意`).
- **Tangible UI prototypes**: On feature-upgrade slides, show realistic Before (error state / friction) vs After (queued messages / approval card / live UI) using `.ba-split`.
- **Symmetric roadmap & Q&A**: Keep the 3-column `.phase-cols` roadmap equal height with single-line card titles, and end on a 4×2 interactive Q&A slide (`1–8` shortcuts).

---

## Runtime Subtitle Compatibility (All 3 Presets)

Every preset wires the exact same subtitle controls:
- Static default persisted in `/*DECK_CONFIG_START*/ window.__DECK_CONFIG__ = { style, subtitles }; /*DECK_CONFIG_END*/`.
- Runtime toggle via keyboard `C` or toolbar button `字幕 (C)`.
- URL override via `?subtitles=on` or `?subtitles=off`.
- Video recording override via `record-deck-video.mjs --subtitles on|off`.
