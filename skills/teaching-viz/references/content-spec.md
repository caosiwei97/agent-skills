# Content and data

Each lesson cites authoritative sources, marks proposal/implemented/mixed status and labels synthetic examples. Preserve identities, defaults, status codes, ownership and transaction boundaries. Do not invent product guarantees.

Course data in course.json contains title, description, status, limitations and lessons. See the bundled working example for field shapes. Each lesson has id/title/group/question/goal/prerequisites, story/mechanism/workedExample/limitations/sources, labeled inputs with explicit values, experiments with expected outcomes, steps, tables, api examples and a quiz with feedback for every choice.

Each lesson also carries a `sequence` spec: `actors: [{id,label,kind}]` (human/app/service/db/scan/tx/ext/task/pkg/ctx/run/client/key) and `arrows: {engineEventTitle: [fromId, toId]}`. Arrow keys must match engine event titles exactly (same title across branches may map differently); unmapped events render as notes. This one spec drives both the static sequenceDiagram (common prefix factored, branches as alt/else, outcome responses) and the animated swimlane view. Derive actors from the real interaction topology — who calls whom, where state lives — not from document headings.

Each lesson's `api` drives the 接口 tab: method/path plus optional auth/surface/section/status/query, requestNote/responseNote prose from the authoritative doc, requestExample/requestSpecification/responseExample objects, and completeExamples [{label,value}] for full success/failure payloads (collapsible JSON blocks). Each lesson's `db` renders the 数据库 tab: note (proposal status and conventions), relations prose, tables [{name, note, fields:[{name,type,key?,note?}]}] with PK/FK/UQ badges, and an optional mermaid `diagram` (erDiagram subset covering only the tables this lesson touches). Never present proposed tables as shipped; keep the proposal marker visible.

Tabs are dynamic per lesson via `views: {knowledge, api, db, sequence, interactive, code}` (defaults: all true except code). Knowledge articles use `intro` (2–3 paragraph scene) and `points: [{title, body}]` (one section per knowledge point, 3–5 paragraphs, ez-explain original wording); rendered knowledge.md keeps 验证边界/来源 at the end.

simulate(id,input) returns {outcome,summary,events,state,checks}. Each event has {title,detail,before,after}; each check has {name,pass}. Browser and CLI share the same engine. Expected outcomes are declared independently in experiments and asserted by the CLI.

The article explains the problem, actor, changed condition, reason, persistent state and simulation limits. No minimum length. Mindmap headings reflect the article. Optional Astro loaders may require @title/@group/@description metadata; inspect their actual implementation rather than assuming discovery or sanitization.

Optional visual: {title,note,groups:[{title,commit?,fields:[{label,key}]}]} reads actual state fields at the displayed step. For comparisons use {title,note,compare:[{title,input,keys,explanation}]}; each lane runs the same engine with only the declared input change. Do not use fields that are not present in the engine state. API completeExamples contains labeled request/response objects from verified source sections, rendered on demand.
