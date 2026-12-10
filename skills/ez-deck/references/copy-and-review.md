# Copywriting, Terminology Fidelity, Audience Calibration & Review Rubric

Table of Contents:
1. Pre-Generation Hard Gate: Domain Fidelity & Anti-Over-Analogy
2. Audience Calibration & Progressive Prerequisite Primer
3. De-AI Copywriting, Titles & Number Formatting
4. Information Density, Splitting & Fact-Checking
5. Independent Review Rubric (P0 / P1 / P2)

---

## 1. Pre-Generation Hard Gate: Domain Fidelity & Anti-Over-Analogy

**Execute this gate BEFORE writing HTML** (Step 2.5 in `SKILL.md`). Plain, readable Chinese means clear causal logic — NEVER dumbing down professional or historical material into cutesy slang, nor forcing non-technical themes into rigid engineering templates.

### 1.1 Technical / Engineering Topics: Preserve Canonical Nouns

| Forbidden Over-Analogy | Why It Fails | Accurate Engineering Replacement |
|---|---|---|
| `临时工` / `临时工间` | Erases lifecycle & isolation semantics | `按单派生的 Executor Session` / `独立 git worktree 执行器` |
| `工单机` / `单仓工单机` | Vague metaphor; obscures architecture | `单仓事件驱动状态机` / `单核自治编排器` |
| `多角色工位` / `工作室` (in tech decks) | Trivializes multi-agent isolation | `专职角色隔离的常驻 Agent 集群` / `多角色常驻 Bot 编排` |
| `拔线` / `拔线重连` | Hides session handoff & routing mechanics | `上下文 60% 触发 Session Handoff` / `routes.json 动态路由切换` |
| `拉电闸` / `刹车` (as sole title) | Masks deterministic script-enforced budget guards | `程序化硬熔断（Budget Guard）` / `预算触顶熔断升级` |
| `偷师` / `把好零件借过来` | Informal slang unsuitable for architecture review | `架构互补与能力借鉴` / `可优先复用的核心机制` |
| `大货车` / `看账本` / `收银台` | Forces readers to translate metaphors back to code | `批量异步队列` / `单写者 SQLite 事务日志` / `确定性 Gate 校验层` |

**Hard Rules (Technical Topics)**:
1. Primary headings & SVG architecture nodes MUST keep canonical engineering terms (`Executor Session`, `Outbox`, `Mandate`, `Gate`, `Eval`, `Session Handoff`, `Budget Guard`, `git worktree`, `SQLite COMMIT`).
2. Explain mechanisms through observable runtime behavior, not cute metaphors.
3. Strip informal fillers (`干瞪眼`, `人肉去翻`, `样子工程`, `乖乖排队`, `死死挡住`, `拿手好戏`, `最大的坑`).

### 1.2 History, Humanities, Science & Product Topics: Historical/Factual Precision & Natural Voice
- Keep authentic dates, place names, unit designations, primary sources, and scholarly caveats (explicitly note contested estimates or historical disagreements when relevant).
- Never force software/architecture terminology or an engineering Q&A structure onto history, literature, science, or general storytelling decks.
- Choose visuals and closing pages that match the subject's natural narrative arc (see `references/layout-patterns.md`).

---

## 2. Audience Calibration & Progressive Prerequisite Primer

Match explanation depth strictly to `--audience` collected in Step 1:

| Audience (`--audience`) | Prerequisite Primer Slide? | Terminology & Bridging Policy |
|---|---|---|
| **`tech`** (资深技术 / 领域专业) | **No** — skip primer, enter core depth directly | Full canonical domain terms in all titles, diagrams, and subtitles. Emphasize invariants, causal constraints, failure modes, and primary source anchors. |
| **`frontend`** (前端 / 跨界半技术) | **Yes** — ground topic context + insert 1 compact **Prerequisite Concepts** slide after Cover | First anchor **where this topic sits & why it exists**, unpack 3–4 core primitives (plus any external framework cited later), and use **2–3 line isomorphic JS/TS code bridges** + exact constraint delta instead of vague metaphor labels. |
| **`non-tech`** (大众科普 / 非技术业务) | **Yes** — insert 1 dedicated **Context / Background** slide after Cover | Lead with concrete scenes and observable outcomes; pair unfamiliar terms with crisp 1-line plain glosses (`Outbox（事务发件箱，保证通知严格按序发出）`). Never invent silly nicknames. |
| **`<custom>`** (其他自定义受众) | Ask 1 brief follow-up sentence in Step 1 to calibrate familiarity | Insert primer only if the topic crosses into unfamiliar territory. |

**Progressive Single-Spine Check (Mandatory before Step 3)**:
- Read all slide titles in sequence: each slide must answer a question raised by the previous slide.
- Reject multi-topic mashups and ensure the closing slide resolves the main spine rather than tacking on filler questions.

---

## 3. De-AI Copywriting, Titles & Number Formatting

Write like a sharp domain expert speaking clearly to intelligent peers.

**Title Rules**:
- For `mechanism` & `keynote`: Use crisp `类别：具体结论` (one colon maximum; never double-colon stacks or clickbait slogans).
- For `editorial`: Short crisp headline (4–14 Chinese chars) conveying the concrete turning point or action, paired with eyebrow metadata.
- Omit meaningless version badges and dates on the cover unless explicitly requested.

**Forbidden Corporate & AI Buzzwords**:
- Strip: `底座`, `抓手`, `赋能`, `收口`, `闭环`, `飞轮`, `沉淀`, `基建`, `全链路`, `定锚`, `降本增效`, `深度重构`.
- Avoid `"不是……而是……"` rhetorical flips and mechanical three-part parallel slogans.

**Number & Unit Rules**:
- In Chinese decks, format numbers `>= 10,000` consistently with `w` (e.g., `2.89w 次`) unless exact historical/financial precision is required (e.g., `3 万余人` or exact census/casualty figures).
- Every ratio/percentage must state what it measures (`任务成功率 95.7%`, not bare `95.7%`).
- Every simulated/illustrative value MUST be labeled (`示意`, `示例数据`, `目标示意`).

---

## 4. Information Density, Splitting & Fact-Checking

Ask 3 checks per slide:
1. Can the target audience grasp the slide's core point within **5 seconds**?
2. Does any card exceed **2–3 short lines** (~35–45 Chinese chars)?
3. Is a bottom summary strip merely repeating the diagram right above it? (If yes, remove it.)

When crowded: **split into two focused slides** rather than shrinking fonts, or move prose into a step-by-step Rough.js visual transition.

**Fact-Checking & Cross-Slide Visual Consistency**:
- Cross-check every date, metric, threshold, file path, and source across all slides so nothing contradicts.
- **Legend-to-arrow & label color lock**: If the legend defines red = side A and blue = side B, verify every arrow, unit flag, AND corresponding text annotation uses the matching semantic color (never label enemy movements in friendly red text).
- **Count, arithmetic, single-source data & refrain parity**: Verify title-to-body arithmetic (e.g., "原判 4 个团，实为 6 个团" is a delta of 2), serial-vs-parallel single-task durations (if Task B takes 38 min with context-switch overhead, parallel Task B cannot rise to 41 min!), progress-bar fill vs percentage text (`34%` cannot sit above an empty `0%` bar), queue depth vs visual saturation (`3/256` cannot light up a 100% red "Queue Full" bar — use `createBoundedQueue` / `drawProgressBar`), and keep headline counts/refrains identical across cover, recap, and closing slides.
- **News / benchmark date attribution & protocol arrow direction**: When citing industry metrics (e.g., ecosystem server counts or downloads), attach the exact snapshot date right beside the number — never back-date or forward-date a 2025-12 figure as "mid-2026". On protocol/architecture diagrams, explicitly verify arrow direction matches semantics (e.g., Server announces tools → Host; Host sends call → Server → returns result).
- **Written subtitle vs TTS pronunciation decoupling**: Never write spelled-out Chinese pronunciation hacks (`二零二五年`, `二十 B`) into visible subtitles! Keep crisp written text in `data-subtitle-step-<n>` (or standard `data-narration-step-<n>` with digits like `2025—2026`, `20B` which `tts-audio.mjs` normalizes for speech without altering on-screen display).
- **Spatial, hydrology topology & historical-era accuracy**: On maps/sandboxes, verify macro-geography (e.g., the Great Wall sits north of Chang'an; the Yellow River rises in the Bayan Har Mountains, NOT Qinghai Lake; the Wei River joins the Yellow River north of Chang'an), upstream/downstream ordering, historical-era anachronisms (do not place later-established prefectures on an earlier-year map without explicit modern-reference styling), and ensure maneuver arrows actually connect to their named destination nodes.
- Confirm every pass/fail badge matches its numeric threshold and every chart reference line shares the same unit/granularity as the plotted series.

---

## 5. Independent Review Rubric (P0 / P1 / P2)

### P0 (Must Fix — Blocks Delivery)
- Any factual/historical error, wrong date attribution, reversed protocol arrow, fabricated metric, or cross-slide numeric/arithmetic contradiction (`3/256` full-red bar, serial vs parallel duration contradiction, etc.).
- Any over-simplified folksy slang replacing real engineering terms in technical headings/nodes (`临时工`, `工单机`, `拔线`, `拉电闸`, `偷师`, etc.).
- Any visual overflow, clipped text, overlapping SVG labels, stroked route or solid dot/flag colliding with text (`svgPathTextCollisions` / `svgShapeTextCollisions`), yellow halo stroke polluting white cards or dark blocks, CSS Grid blowout, `100vh` usage, or unreadable white-on-light buttons under dark-host CSS variables.
- Any **multi-step spoiler, blank beat, or step-advance flash-wipe** (`stepLeakIssues` / `stepFlashWarnings`), or audio/visual off-by-one beat mismatch.
- Broken playback/editor contracts (`controlsOk: false`, `editorOk: false`) or detached `gsap.to/fromTo` outside `tl`.
- Unmarked simulated data presented as real measurement.

### P1 (Should Fix Before Delivery)
- **Rigid template cloning**: Mechanically forcing an 8-card Q&A ending onto a story/history/tutorial deck where a panoramic recap, cheat sheet, or takeaway closing fits far better; or burying key takeaways of a `--output video` deck inside click-to-switch tabs.
- Remaining corporate/AI buzzwords, double-colon titles, or prose walls that should be split or animated.
- Missing topic context or prerequisite primer for `frontend` / `non-tech` audiences, undefined external frameworks/names cited mid-deck without introduction, or unnecessary elementary primer for `tech` audiences.
- Broken causal progression across slides, redundant summary strips, or visibly unbalanced left/right columns.

### P2 (Polish)
- Single-character orphan wraps on card titles.
- Inconsistent Chinese/English spacing or punctuation.
- Minor step-dot or fullscreen toolbar contrast polish.
