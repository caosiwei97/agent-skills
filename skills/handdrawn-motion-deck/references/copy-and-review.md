# Copywriting, De-AI Rules & Independent Review Rubric

Table of Contents:
1. Copywriting & De-AI Rules
2. Information Density & Splitting Rules
3. Fact-Checking & Consistency Checks
4. Independent Review Rubric (P0 / P1 / P2)

---

## 1. Copywriting & De-AI Rules

Write like a senior engineer explaining real work clearly to peers — never like a corporate buzzword generator.

**Title Rules**:
- Format: `类别：具体结论` (e.g., `路由机制：确定性 Gate 先过滤，再交模型研判`).
- One colon maximum (only separating category and concrete conclusion). Never stack two colons or use clickbait slogans.
- Cover slide omits version numbers and dates unless explicitly requested.

**Forbidden Buzzwords & AI Tics**:
- Replace vague corporate jargon: `底座`, `抓手`, `赋能`, `收口`, `闭环`, `飞轮`, `沉淀`, `基建`, `全链路`, `定锚`, `降本增效`, `深度重构`.
- Avoid "不是……而是……" rhetorical reversals and repetitive three-part parallelisms.
- Avoid forced folksy slang mixed with jargon (`干瞪眼`, `人肉去翻`, `样子工程`).
- Keep accurate engineering terms (`worktree`, `Outbox`, `RBAC`, `SIGTERM`, `SQLite`, `Playwright`) — plain language means clear structure, not dumbing down technical nouns.

**Number & Unit Rules**:
- For Chinese decks, format numbers `>= 10,000` with `w` (e.g., `2.89w 次`, `18.48w 次`, `1.10w`), keeping axis ticks and cards consistent.
- Every rate/percentage must name its numerator/denominator or meaning (`成功率 95.7%`, not bare `95.7%`).
- Every simulated/projected number must be explicitly labeled (`示意`, `目标示意`, `按 31 天折算`).

---

## 2. Information Density & Splitting Rules

Ask these 3 questions for every slide:
1. Can an audience member grasp the slide's point within **5 seconds**?
2. Is any card exceeding **2–3 short lines** (~35–45 Chinese chars)?
3. Are bottom summary cards merely repeating what the diagram above already said? (If yes, delete the redundant bottom strip.)

When a slide feels crowded:
- **Split into two focused slides** rather than shrinking font sizes.
- **Convert prose into visual mechanics**: replace a 4-bullet explanation of a workflow with a 3-step Rough.js animation showing items moving from Stage A to Stage B.

---

## 3. Fact-Checking & Consistency Checks

Before locking copy:
- Cross-check every metric, ID, issue number, and architecture term across all slides so Slide 2, Slide 8, Slide 15, and Q&A never contradict each other.
- Verify that every pass/fail badge matches its threshold (e.g., do not display `94.3% PASS` under a `>= 95%` gate header).
- Verify that every chart reference line shares the same unit/granularity as the bars/points (never draw a monthly budget line on a daily call count chart).

---

## 4. Independent Review Rubric (P0 / P1 / P2)

Use this rubric for self-review or when delegating an independent review to another model/session:

### P0 (Must Fix — Blocks Delivery)
- Any factual error, fabricated metric, wrong source/issue citation, or cross-slide numeric contradiction.
- Any visual overflow, clipped text, overlapping SVG label, CSS Grid blowout, or unreadable text under dark-host mode (e.g., white text on pale buttons).
- Interactive state mismatches (e.g., approved action still showing "Pending" header, revoked arrow still highlighted, presenter clicker unable to reach a slide state).
- Unmarked simulated data presented as real production measurement.

### P1 (Should Fix Before Delivery)
- Remaining AI buzzwords, double-colon titles, or prose walls that should be animated/split.
- Redundant summary strips repeating the chart directly above them.
- Noticeable empty voids caused by unbalanced left/right columns.

### P2 (Polish)
- Single-character orphan wraps on card titles.
- Inconsistent punctuation or spacing between Chinese and English tokens.
- Fullscreen toolbar color contrast or step-dot polish.
