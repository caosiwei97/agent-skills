---
name: teaching-viz
description: Turn documents and system designs into progressive interactive lessons, executable simulations and a locally runnable teaching site. Use for 教学可视化、分步理解方案 and 可运行教学案例.
---

# Teaching Viz

Teach mechanisms through observable experiments. Preserve the distinction between implemented behavior, a proposal, and a simplified simulation.

## Establish the teaching task

Infer source paths, learner needs and output location from the conversation before asking. Read authoritative sources and their status. Keep sources unchanged. Record precise section/line references per lesson. Never present a proposed API or table as shipped.

Organize by prerequisite and learner question, not mechanically by Markdown headings. Combine duplicate sections and keep reference lists as supporting material. Every lesson needs a concrete situation, a question the learner can answer afterward, one principal mechanism, a normal path, a changed condition, computed results, a causal explanation and a transfer question with feedback.

Show the course outline briefly. If autonomous generation/revision is already authorized, proceed without another approval gate. Ask only when a missing scope choice materially affects the result. --dry-run is analysis only: no writes, clone or installation.

## Choose a reliable runtime

Read [runtime.md](references/runtime.md).

Default: the bundled Astro site starter in `assets/site` — the same UI as the reference agent-loop-demo (dark theme, knowledge tree, per-case tabs: 知识点/全景图/流程图/交互演示/代码, in-browser execution via WebContainer). Content plugs in through `cases/` and `course.json`; the frontend loads them at build time, so no UI code changes per course.

- Site: `pnpm install && pnpm dev / build / preview`. `tools/render-cases.mjs` renders the five per-case artifacts from course.json; `tools/validate.mjs` is offline CLI validation.
- Case scripts are dependency-free ESM by default; declare extra npm deps in course.json `runtimeDependencies` only when the topic truly needs them (WebContainer then installs them at run time).
- Do not force an Agent Loop or AI SDK onto unrelated subjects. Preserve existing framework choices when practical. Never remove an existing .git or replace a nonempty output directory.

Run python3 scripts/scaffold.py --output /absolute/new-course from this skill directory. The bundled starter refuses nonempty destinations. Author course.json and cases/lib/engine.mjs. The engine exposes simulate(lessonId,input), with deterministic computed events, state, outcome and named checks. CLI and browser share that same engine.

No live LLM calls, secrets, business writes or shared database access in teaching simulations.

## Author the course

Read [content-spec.md](references/content-spec.md) and [interactive-html-spec.md](references/interactive-html-spec.md). Follow the working schema in assets/site/course.json.

Use concise explanations in the learner’s language; do not pad to word or line quotas. Walk one example from situation through decisions to outcome. Put concrete API input/output and data relationships next to the action, with complete structures available on demand.

Every lesson carries a `sequence` spec (actors + per-event-message routes keyed by engine event titles). It drives two views from one source: the static Mermaid `sequenceDiagram` (common prefix factored, divergent branches as alt/else) and the animated swimlane in interactive.html. Author it from the real interaction order, not from headings.

Each lesson's `api` (method/path, request/response notes, full JSON examples) and `db` (field tables with PK/FK/UQ badges, relations prose, a lesson-scoped mermaid erDiagram) render in the separate 接口 and 数据库 tabs — put the concrete request parameters, return payloads and touched table designs there, sourced from the authoritative documents with the proposal status visible.

Tabs are dynamic: each lesson declares `views` (knowledge/api/db/sequence/interactive/code booleans; defaults are all true except `code`, which a teaching course opts into only when learners must read or run the case source). The knowledge tab always comes first. When a tab is enabled, its data must exist.

Knowledge articles are written with the ez-explain workflow (load the `$ez-explain:SKILL.md` behavior): read the source docs, extract the knowledge skeleton, split the lesson into one section per knowledge point (`points: [{title, body}]`, 3–5 paragraphs each: setup → mechanism → caveat), rewrite everything in fresh wording with new analogies and reconstructed examples (no sentence shared with the source docs), open with a 2–3 paragraph concrete scene (`intro`), no AI-filler phrases, and keep the 验证边界/来源 sections. Mermaid aids follow ez-explain rules (sequenceDiagram for multi-actor interaction, flowchart for branching, stateDiagram for state transitions; label messages with numbers).

interactive.html is animation-first, not prose-first: participants on swimlanes, message arrows drawn step by step, object state cards flashing changed fields, a side-by-side compare mode for two conditions, prose folded into a collapsed "why" section. An injected failure must change the computed result and reveal the protected invariant. Do not disguise prerecorded output as execution. Show limits beside results: an in-memory transaction illustrates a rule, not PostgreSQL concurrency correctness.

Generate per lesson via `node tools/render-cases.mjs`: knowledge.md (situation/mechanism/example/limits/sources), index.mjs (all experiments and assertions, nonzero exit on failure), diagram.mmd (sequenceDiagram export), mindmap.md (actual article headings), interactive.html (standalone animated simulation). Extra support files are allowed. Use stable ASCII slugs. On --only, regenerate only the named case and required indexes, preserving authored files.

Run node tools/render-cases.mjs, node tools/validate.mjs, pnpm build and pnpm preview in the generated project.

## Verify behavior and learning effect

Read [validation.md](references/validation.md). Run every lesson, failure case and assertion, then production build. Check input changes, reset, repeated runs, quiz explanations, keyboard use (two consecutive steps, condition change and reset without losing focus), direct links and narrow screens in a real browser. Inspect desktop/mobile screenshots. A successful build alone is not teaching evidence.

Verify each lesson's sequenceDiagram renders in the site's 流程图 tab (a real Mermaid render, not just an exported .mmd). In 交互演示, play the animation, confirm arrows and state cards track the engine steps, and run the compare mode on two conditions. State untested capabilities honestly.

When independent review is requested, give a fresh reviewer the actual site, source references and learner tasks. Ask them to solve a normal case and an unseen variant and explain the causal rule. Save concrete findings. Feed general generation failures back into the skill/starter, fix course facts in the course, and rerun affected checks.

## Deliver

Deliver a running local URL, source project, built site, standalone HTML, start/build/validation commands and evidence with known limits. Test the built directory using `pnpm preview` (it sends the COOP/COEP headers WebContainer needs). Use host-managed persistent services, record exact process identity and check existing listeners before starting duplicates.

Document network/hosting requirements and offline behavior. The site needs `pnpm install` once; WebContainer boots from the network on first run and the code editor loads from a CDN, while knowledge/diagram/interactive/mindmap views work offline. Standalone interactive.html files open from disk. Localhost is local delivery, not public hosting. Publishing private source material requires authorization for that destination.
