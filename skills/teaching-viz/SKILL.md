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

- Portable (default): dependency-free ESM for Node and browser, static HTML/CSS/JS and a local Node HTTP server. Use for business flows, permissions, state machines and architecture.
- Astro/WebContainer (optional): reuse compatible projects or inspect and pin the external template. Read [index-mjs-spec.md](references/index-mjs-spec.md). Do not force an Agent Loop or AI SDK onto unrelated subjects.

No live LLM calls, secrets, business writes or shared database access in teaching simulations. Preserve existing framework choices when practical. Never remove an existing .git or replace a nonempty output directory.

Run python3 scripts/scaffold.py --output /absolute/new-course from this skill directory. The bundled portable starter refuses nonempty destinations. Author course.json and cases/lib/engine.mjs. The engine exposes simulate(lessonId,input), with deterministic computed events, state, outcome and named checks. CLI and browser share that same engine.

## Author the course

Read [content-spec.md](references/content-spec.md) and [interactive-html-spec.md](references/interactive-html-spec.md). Follow the working schema in assets/portable/course.json.

Use concise explanations in the learner’s language; do not pad to word or line quotas. Walk one example from situation through decisions to outcome. Put concrete API input/output and data relationships next to the action, with complete structures available on demand.

Choose a visual form that exposes the mechanism: a shared commit boundary for atomic state changes, parallel copy/permission chains for sharing, or explicit identity and reference links for debug flows. Use lesson.visual in the portable starter for source-grounded object groups or computed comparisons; do not use the same generic event list as the sole explanation for every topic.

An injected failure must change the computed result and reveal the protected invariant. Do not disguise prerecorded output as execution. Show limits beside results: an in-memory transaction illustrates a rule, not PostgreSQL concurrency correctness.

Generate per lesson: knowledge.md (situation/mechanism/example/limits/sources), index.mjs (all experiments and assertions, nonzero exit on failure), diagram.mmd (focused Mermaid export), mindmap.md (actual article headings), interactive.html (standalone simulation and explanatory feedback). Extra support files are allowed. Use stable ASCII slugs. On --only, regenerate only the named case and required indexes, preserving authored files.

Run node tools/build.mjs, node tools/validate.mjs and npm start in the generated project.

## Verify behavior and learning effect

Read [validation.md](references/validation.md). Run every lesson, failure case and assertion, then production build. Check input changes, reset, repeated runs, quiz explanations, keyboard use (two consecutive steps, condition change and reset without losing focus), direct links and narrow screens in a real browser. Inspect desktop/mobile screenshots. A successful build alone is not teaching evidence.

Parse Mermaid with a real parser/renderer when claiming Mermaid validity. The portable site draws an explicit lesson step graph; the .mmd export is separate, not a rendered Mermaid view. State untested capabilities honestly.

When independent review is requested, give a fresh reviewer the actual site, source references and learner tasks. Ask them to solve a normal case and an unseen variant and explain the causal rule. Save concrete findings. Feed general generation failures back into the skill/starter, fix course facts in the course, and rerun affected checks.

## Deliver

Deliver a running local URL, source project, built site, standalone HTML, start/build/validation commands and evidence with known limits. Test the built directory using the documented production server. Use host-managed persistent services, record exact process identity and check existing listeners before starting duplicates.

Document network/hosting requirements and offline behavior. Portable mode needs no package installation. Do not promise file:// compatibility for the whole site; only standalone HTML supports it. Localhost is local delivery, not public hosting. Publishing private source material requires authorization for that destination.
