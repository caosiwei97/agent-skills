# Copywriting, Terminology Fidelity, Audience Calibration & Review Rubric

Table of Contents:
1. Pre-Generation Hard Gate: Terminology Fidelity & Anti-Over-Analogy
2. Audience Calibration & Progressive Prerequisite Primer
3. De-AI Copywriting, Titles & Number Formatting
4. Information Density, Splitting & Fact-Checking
5. Independent Review Rubric (P0 / P1 / P2)

---

## 1. Pre-Generation Hard Gate: Terminology Fidelity & Anti-Over-Analogy

**Execute this gate BEFORE writing HTML** (Step 2.5 in `SKILL.md`). Plain, readable Chinese means clear logical structure — NEVER dumbing down engineering systems into cutesy life analogies or non-technical coined words.

### Forbidden Over-Analogies & Coined Non-Technical Slang

| Forbidden Expression | Why It Fails | Accurate Engineering Replacement |
|---|---|---|
| `临时工` / `临时工间` | Erases lifecycle & isolation semantics | `按单派生的 Executor Session` / `独立 git worktree 执行器` |
| `工单机` / `单仓工单机` | Vague metaphor; obscures architecture | `单仓事件驱动状态机` / `单核自治编排器` |
| `八人工作室` / `工位` (in tech decks) | Trivializes multi-agent isolation | `8 个专职常驻 Bot` / `角色隔离编排` |
| `拔线` / `拔线重连` | Hides session handoff & routing table mechanics | `上下文 60% 触发 Session Handoff` / `routes.json 动态路由切换` |
| `拉电闸` / `刹车` (as sole title) | Masks deterministic script-enforced budget guards | `程序化硬熔断（Budget Guard）` / `预算触顶熔断升级` |
| `偷师` / `把好零件借过来` | Informal slang unsuitable for architecture review | `架构互补与能力借鉴` / `可优先复用的 6 项工程机制` |
| `大货车` / `看账本` / `收银台` | Forces readers to mentally translate metaphors back to code | `批量异步队列` / `单写者 SQLite 事务日志` / `确定性 Gate 校验层` |

### Hard Rules for Technical Accuracy
1. **Primary headings & SVG architecture nodes MUST use canonical engineering terms** (`Executor Session`, `Outbox`, `Mandate`, `Gate`, `Eval`, `Subscription`, `Session Handoff`, `Budget Guard`, `git worktree`, `SQLite COMMIT`).
2. **Explain mechanism through concrete runtime behavior, not metaphors**: Instead of saying "拉电闸", show `review-budget-guard.mjs` counting `local_review = 2/2`, `ci_review = 3/3`, `dispatch = 12/12` and transitioning state to `Needs you` escalation.
3. **Zero informal fillers in titles or subtitles**: Avoid `干瞪眼`, `人肉去翻`, `样子工程`, `乖乖排队`, `死死挡住`, `拿手好戏`, `最大的坑`. Replace with crisp engineering prose (`同步阻塞`, `人工排查`, `进入 Queued 等待`, `按序阻塞后续消息`, `核心优势`, `已知约束`).

---

## 2. Audience Calibration & Progressive Prerequisite Primer

Match explanation depth strictly to `--audience` collected in Step 1:

| Audience (`--audience`) | Prerequisite Primer Slide? | Terminology & Analogy Policy |
|---|---|---|
| **`tech`** (资深技术 / 后端架构) | **No** — skip primer, enter architecture directly | Full canonical engineering terms in all titles, diagrams, and subtitles. Zero folksy analogies. Emphasize invariants, failure modes, state transitions, and primary source paths. |
| **`frontend`** (前端 / 半技术背景) | **Yes** — ground topic context + insert 1 compact **Prerequisite Concepts** slide after Cover | First anchor **where this topic sits & why it exists**, unpack 3–4 backend/Agent primitives (plus any external framework cited later, e.g., `dsh`), and use **2–3 line isomorphic JS/TS code bridges** (e.g., `{ ...baseConfig, ...profile }` + the exact backend constraint delta) instead of vague metaphor labels. Keep exact engineering terms in all subsequent slides and avoid dumping unrelated internal plugin names (`hmr`, etc.). |
| **`non-tech`** (非技术 / 产品业务) | **Yes** — insert 1 dedicated **Prerequisite Concepts** slide after Cover | Lead with business outcome and observable workflow; brief plain-language glosses are allowed on the primer slide or secondary subtitle ONLY if immediately paired with the real term (e.g., `Outbox（事务发件箱，确保通知严格按序发出）`). Never invent silly nicknames. |
| **`<custom>`** (其他自定义受众) | Ask 1 brief follow-up sentence in Step 1 to determine familiarity | Insert primer if the topic crosses into unfamiliar engineering territory; skip if audience already owns that domain. |

**Prerequisite Primer & Context Grounding Blueprint** (1 slide, clean 2×2 or 3-row visual glossary):
- Start with a 1-line **Context Anchor** (what system/evolution stage we are in and why this topic exists) so readers entering cold are never lost.
- Show at most **3–4 highest-frequency unfamiliar terms** that unlock the rest of the deck.
- **Zero Undefined External Systems**: Every external framework, repo, or submodule referenced in later slides (`dsh`, `dsh-base`, `BullMQ`, etc.) MUST either appear here or be introduced in 1 crisp line on first mention—never assume prior knowledge.
- Each item gives: **Exact Term** + **What problem it solves in 1 sentence** + **Mini visual cue** (never a 200-word textbook paragraph).

**Progressive Single-Spine Check (Mandatory before Step 3)**:
- Read all slide titles in sequence: each slide must answer a question directly raised by the previous slide.
- Reject multi-topic mashups (e.g., cramming config layering + prompt-cache layout + unrelated permission edge-cases into one 10-slide deck) and ensure any closing quiz/takeaway tests the main spine rather than a tangent.

---

## 3. De-AI Copywriting, Titles & Number Formatting

Write like a senior engineer explaining real production systems clearly to peers.

**Title Rules**:
- For `mechanism` & `keynote`: Use `类别：具体结论` (e.g., `准入机制：确定性 Gate 先过滤，再交 Eval 研判`). One colon maximum; never double-colon stacks or clickbait slogans.
- For `editorial`: Short crisp headline (6–14 Chinese chars) conveying the concrete engineering action or invariant (e.g., `前台满 5 秒，自动转后台 Job`), paired with eyebrow metadata.
- Omit version badges and dates on the cover unless explicitly requested.

**Forbidden Corporate & AI Buzzwords**:
- Strip: `底座`, `抓手`, `赋能`, `收口`, `闭环`, `飞轮`, `沉淀`, `基建`, `全链路`, `定锚`, `降本增效`, `深度重构`.
- Avoid `"不是……而是……"` rhetorical flips and mechanical three-part parallel slogans.

**Number & Unit Rules**:
- In Chinese decks, format numbers `>= 10,000` consistently with `w` (e.g., `2.89w 次`, `18.48w 次`).
- Every ratio/percentage must state what it measures (`任务成功率 95.7%`, not bare `95.7%`).
- Every simulated/illustrative value MUST be labeled (`示意`, `示例数据`, `目标示意`).

---

## 4. Information Density, Splitting & Fact-Checking

Ask 3 checks per slide:
1. Can the target audience grasp the slide's core invariant within **5 seconds**?
2. Does any card exceed **2–3 short lines** (~35–45 Chinese chars)?
3. Is a bottom summary strip merely repeating the diagram right above it? (If yes, remove it.)

When crowded: **split into two focused slides** rather than shrinking fonts, or move prose into a step-by-step Rough.js state transition.

**Fact-Checking**:
- Cross-check every metric, threshold, file path, and issue/PR ID across all slides and Q&A so nothing contradicts.
- Confirm every pass/fail badge matches its numeric threshold and every chart reference line shares the same unit/granularity as the plotted series.

---

## 5. Independent Review Rubric (P0 / P1 / P2)

### P0 (Must Fix — Blocks Delivery)
- Any factual error, fabricated metric, wrong source citation, or cross-slide numeric contradiction.
- Any over-simplified folksy slang replacing real engineering terms in technical headings/nodes (`临时工`, `工单机`, `拔线`, `拉电闸`, `偷师`, etc.).
- Any visual overflow, clipped text, overlapping SVG labels, CSS Grid blowout, `100vh` usage, or unreadable white-on-light buttons under dark-host CSS variables.
- Interactive state mismatches (approved card still displaying "Pending", revoked edge still highlighted, presenter clicker unable to reach a slide state).
- Unmarked simulated data presented as production measurement.

### P1 (Should Fix Before Delivery)
- Remaining corporate/AI buzzwords, double-colon titles, or prose walls that should be split or animated.
- Missing topic context or prerequisite primer for `frontend` / `non-tech` audiences, undefined external frameworks/submodules cited mid-deck without introduction, or unnecessary elementary primer for `tech` audiences.
- Broken causal progression across slides (jumping between unrelated subtopics, mixing two complex systems side-by-side before one is understood, or a closing quiz testing a tangent instead of the main spine).
- Redundant summary strips or visibly unbalanced left/right columns.

### P2 (Polish)
- Single-character orphan wraps on card titles.
- Inconsistent Chinese/English spacing or punctuation.
- Minor step-dot or fullscreen toolbar contrast polish.
