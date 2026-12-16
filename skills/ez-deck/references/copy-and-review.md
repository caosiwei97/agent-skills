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

### 1.1 Technical / Engineering Topics: Preserve Canonical Nouns & Plain Engineering Verbs

| Forbidden Over-Analogy / Dramatic Metaphor | Why It Fails | Accurate Plain Engineering Replacement |
|---|---|---|
| `临时工` / `临时工间` | Erases lifecycle & isolation semantics | `按单派生的 Executor Session` / `独立 git worktree 执行器` |
| `工单机` / `单仓工单机` | Vague metaphor; obscures architecture | `单仓事件驱动状态机` / `单核自治编排器` |
| `多角色工位` / `工作室` (in tech decks) | Trivializes multi-agent isolation | `专职角色隔离的常驻 Agent 集群` / `多角色常驻 Bot 编排` |
| `拔线` / `拔线重连` | Hides session handoff & routing mechanics | `上下文 60% 触发 Session Handoff` / `routes.json 动态路由切换` |
| `拉电闸` / `刹车` (as sole title) | Masks deterministic script-enforced budget guards | `程序化硬熔断（Budget Guard）` / `预算触顶熔断升级` |
| `偷师` / `把好零件借过来` | Informal slang unsuitable for architecture review | `架构互补与能力借鉴` / `可优先复用的核心机制` |
| `大货车` / `看账本` / `收银台` | Forces readers to translate metaphors back to code | `批量异步队列` / `单写者 SQLite 事务日志` / `确定性 Gate 校验层` |
| **戏剧化自造隐喻词**：`拆门`、`旧门/新门/两扇门`、`过闸`、`撞墙/硬墙`、`撞车`、`截胡`、`走桥`、`探路/问路`、`绕路事故`、`断层`、`双轨期`、`手术`、`止血`、`治准`、`霸榜`、`刷屏`、`点名`、`翻车`、`爆窗`、`卸担` | Not standard engineering terminology; forces engineers to reverse-translate dramatic metaphors back to real behavior | **标准工程名词 + 朴实中文动词**：`下线旧工具`、`共用权限与审批层`、`不支持 multipart`、`重复入口导致误选`、`跳过 search_tools`、`查询接口列表`、`超出上下文上限`、`两套机制并存`、`检索排序优化`、`缓存与降级修复`、`按服务名精确匹配`、`排序被大服务淹没`、`异常绕过平台直连` |

**Hard Rules (Technical Topics)**:
1. Primary headings & SVG architecture nodes MUST keep canonical engineering terms (`Executor Session`, `Outbox`, `Mandate`, `Gate`, `Eval`, `Session Handoff`, `Budget Guard`, `git worktree`, `SQLite COMMIT`) paired with **plain, literal engineering verbs** (`下线`, `合并`, `共用`, `跳过`, `误选`, `不支持`, `超出上限`, `精确匹配`, `优化`, `修复`).
2. Explain mechanisms through **1 concrete Anchor Scenario + observable visual state transitions** (e.g., show `"查订单 #1024"` skipping `search_tools` to call legacy `http_tool` vs calling typed `Order MCP`), NEVER by stuffing abstract jargon walls into boxes, and NEVER by inventing dramatic non-technical metaphors (`拆门`, `过闸`, `霸榜`, `点名`, `撞墙`, `撞车`, `手术`, `止血`, `探路`, `断层`, `双轨期`, `绕路事故`).
3. Cap newly introduced unfamiliar terms at **≤ 2 per slide**; strip informal fillers (`干瞪眼`, `人肉去翻`, `样子工程`, `乖乖排队`, `死死挡住`, `拿手好戏`, `最大的坑`) and dramatic slang. Every deck must clear `audit-deck.mjs` `jargonMetaphorWarnings` and `internalJargonWarnings`.

### 1.2 A/B/C Term Triage & Cold-Reader Test (Preventing Repo-Internal Jargon Leaks)

Keeping "canonical engineering terms" applies to **industry-standard terms the audience knows or needs to learn** — NEVER to opaque project-internal abbreviations, class/layer names, error codes, or 4–8 char compressed backend phrases that only the module author understands. Run this triage in Step 2.5 and Step 5:

| Term Class | Examples (for `frontend` / cross-team readers) | Required Action |
|---|---|---|
| **A · Audience-known universal terms** | `HTTP`, `JSON`, `JWT`, `API`, `any`, `multipart/form-data`, `URL` | Use freely. |
| **B · Core concepts of THIS deck (≤ 4 total)** | `MCP`, `JSON Schema`, `search_tools`, `Worker / 沙箱` | Explain in 1 plain sentence (or 2-line JS/TS analogy) before or on first appearance. |
| **C · Repo-internal codes, classes & compressed phrases** | `Layer 5.5`, `Run 启动锁定权限上界`, `权限漂移`, `ToolConfigTable`, `MCP Wire`, `157 次外溢`, `5001023`, `四级预算降级`, raw commit SHAs (`a1b2c3d4`) on stage cards | **Cut from main stage** if off-spine (keep citations only in `.s-foot` or `data-note`); if essential to the spine, unpack into plain observable behavior (`每次对话开始按用户权限拉列表` / `每次对话` / `返回过大被截断`). Note: standard CS/DB terms (`独占锁`, `WAL`) are allowed when introduced in context. |

**Cold-Reader Test**: Pretend you have never read this repository's code or internal design docs. Read every heading, card label, and SVG badge. If any phrase makes a non-author ask "what does that mean?", either **delete it** or **spell out what the system actually does in plain words**.

### 1.3 History, Humanities, Science & Product Topics: Historical/Factual Precision & Natural Voice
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

**Forbidden Corporate, AI Buzzwords & Punctuation**:
- Strip: `底座`, `抓手`, `赋能`, `收口`, `闭环`, `飞轮`, `沉淀`, `基建`, `全链路`, `定锚`, `降本增效`, `深度重构`.
- Avoid `"不是……而是……"` rhetorical flips, mechanical three-part parallel slogans, and mechanical `第 1 拍：` / `第 2 拍：` prefixes in `cueSub` subtitles.
- **Punctuation parity with `ez-explain`**: Replace `「」` corner brackets with `""` or omit them (`「」` count = 0); keep `——` em-dashes sparse (≤ 3 across the deck, prefer commas/periods).

**Number & Unit Rules**:
- In Chinese decks, format numbers `>= 10,000` consistently with `w` (e.g., `2.89w 次`) unless exact historical/financial precision is required (e.g., `3 万余人` or exact census/casualty figures).
- Every ratio/percentage must state what it measures (`任务成功率 95.7%`, not bare `95.7%`).
- Every simulated/illustrative value MUST be labeled (`示意`, `示例数据`, `目标示意`).

---

## 4. Information Density, Splitting & Fact-Checking

Ask 4 checks per slide:
1. **Mute-Text Test**: If you hide paragraph copy inside boxes/cards, does the graphic itself still show what moved, split, clashed, or passed?
2. Can the target audience grasp the slide's core point within **5 seconds** (with **≤ 2** new unfamiliar terms introduced on this slide)?
3. Does any card exceed **2–3 short lines** (~35–45 Chinese chars), or is a stage SVG carrying multi-sentence prose banners? (If yes, cut prose and animate concrete objects instead.)
4. Is a bottom summary strip merely repeating the diagram right above it? (If yes, remove it.)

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
- Any over-simplified folksy slang or dramatic non-technical metaphor replacing plain engineering verbs/nouns in technical headings, labels, or notes (`临时工`, `工单机`, `拔线`, `拉电闸`, `拆门`, `两扇门`, `过闸`, `霸榜`, `点名`, `撞墙`, `撞车`, `截胡`, `探路`, `止血`, `手术`, `断层`, `双轨期`, `翻车`, `爆窗`, `绕路事故`; `jargonMetaphorWarnings` unresolved).
- Any visual overflow, clipped text, overlapping SVG labels, stroked route or solid dot/flag colliding with text (`svgPathTextCollisions` / `svgShapeTextCollisions`), yellow halo stroke polluting white cards or dark blocks, CSS Grid blowout, `100vh` usage, or unreadable white-on-light buttons under dark-host CSS variables.
- Any **multi-step spoiler, blank beat, or step-advance flash-wipe** (`stepLeakIssues` / `stepFlashWarnings`), or audio/visual off-by-one beat mismatch.
- Broken playback/editor contracts (`controlsOk: false`, `editorOk: false`) or detached `gsap.to/fromTo` outside `tl`.
- Unmarked simulated data presented as real measurement.
- **Box-with-Text SVG failure (fails Mute-Text Test)**: Stage SVG devolves into prose banner boxes or `3+` equal-sized text rectangles chained by arrows with zero concrete carriers/state transitions (`boxTextSoupWarnings` unresolved).
- **Repo-internal jargon leak in plain-explanation / `frontend` / `non-tech` decks (fails Cold-Reader Test)**: Dropping unexplained internal layer/class names (`Layer 5.5`, `ToolConfigTable`), raw commit hashes / internal error codes (`a1b2c3d4`, `5001023`), or compressed backend phrases (`Run 启动锁定权限上界`, `权限漂移`, `四级预算降级`) onto main-stage panels (`internalJargonWarnings` unresolved).

### P1 (Should Fix Before Delivery)
- **Card-grid overuse**: Consecutive (`≥ 2`) or `> 35%` core content slides built purely from HTML `.r-card` / grid boxes without stage graphics (`textCardRatioWarnings` unresolved).
- **Abstract jargon overload**: Introducing `> 2` unfamiliar engineering terms on one slide without grounding them in a concrete Anchor Scenario (request, payload, or UI state).
- **Rigid template cloning**: Mechanically forcing an 8-card Q&A ending onto a story/history/tutorial deck where a panoramic recap, cheat sheet, or takeaway closing fits far better; or burying key takeaways of a `--output video` deck inside click-to-switch tabs.
- Remaining corporate/AI buzzwords, double-colon titles, or prose walls that should be split or animated.
- Missing topic context or prerequisite primer for `frontend` / `non-tech` audiences, undefined external frameworks/names cited mid-deck without introduction, or unnecessary elementary primer for `tech` audiences.
- Broken causal progression across slides, redundant summary strips, or visibly unbalanced left/right columns.

### P2 (Polish)
- Single-character orphan wraps on card titles.
- Inconsistent Chinese/English spacing or punctuation.
- Minor step-dot or fullscreen toolbar contrast polish.
