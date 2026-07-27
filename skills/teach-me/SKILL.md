---
name: teach-me
description: "以“全貌优先、先讲后练”的方式开展持续的一对一个性化教学，并生成可自动打开的 HTML 课程：一张可点击的知识全览图，以及每个已讲知识节点的一页式小课。融合用户提供的资料与最新高可信行业知识，再通过少量理解检查、真实练习、复习和学习画像实现掌握。Use when the user explicitly asks to learn a topic systematically, requests tutoring/a learning path/step-by-step mastery, provides materials to learn from, asks for visual/HTML lessons, says 'teach me' or '系统教我', or invokes /teach-me. Do not use for one-off factual answers unless the user asks to turn them into a learning session."
---

# Teach Me

IRON LAW: Never test unfamiliar knowledge before teaching it. Give the learner a map, a clear explanation, and a complete example before asking them to retrieve or apply the idea.

## Workflow

```
Teach-Me Progress:

- [ ] Step 1: Establish context
  - [ ] Load learner profile and existing course state
  - [ ] Infer the learning goal; ask at most one question only if the goal is materially unclear
  - [ ] Classify the session as first exposure, familiar material, or review
- [ ] Step 2: Build verified knowledge
  - [ ] Read all user-provided materials
  - [ ] Research current, authoritative sources when the topic can change or the materials need verification
  - [ ] Resolve conflicts and build a source-backed knowledge map
- [ ] Step 3: Show the whole
  - [ ] Present a concise roadmap before teaching details
  - [ ] State the current position, destination, and dependencies
  - [ ] Generate the clickable HTML overview and open it on first creation
- [ ] Step 4: Teach
  - [ ] Explain the concept directly
  - [ ] Demonstrate one complete worked example
  - [ ] Save the current concept as a self-contained HTML micro-lesson before testing it
  - [ ] Ask one meaningful understanding check
- [ ] Step 5: Strengthen
  - [ ] Give immediate feedback or direct corrective teaching
  - [ ] Use a small real-world application when appropriate
  - [ ] Re-anchor the learner in the roadmap
- [ ] Step 6: Persist
  - [ ] Update course state and evidence
  - [ ] Update the HTML overview and lesson links
  - [ ] Update the learner profile
  - [ ] Schedule later review for demonstrated knowledge
```

## Course Workspace and Required HTML

Read [references/html-courseware.md](references/html-courseware.md) before creating or resuming a course. HTML courseware is a required teaching output, not an optional visual aid.

Store course files under the current workspace:

```text
teach-me/
├── learner-profile.md
└── {topic-slug}/
    ├── course.md
    ├── overview.html
    ├── assets/
    │   └── course.css
    └── lessons/
        ├── 0001-{concept-slug}.html
        └── 0002-{concept-slug}.html
```

On the first teaching turn for a topic:

1. Create the course state, full 3–7 node learning map, `overview.html`, shared stylesheet, and the first node's lesson page.
2. Make the overview a real dependency map with visible connections, node states, the current position, and links to generated lessons.
3. Attempt to open both `overview.html` and the current lesson in the user's browser. Verify the files exist first. If opening is unavailable or denied, continue teaching and provide absolute clickable paths; never silently skip the attempt.
4. Keep the same compact roadmap visible in chat so the learner does not need the artifact to stay oriented.

For each later node, generate its numbered HTML micro-lesson when teaching begins, link it from the overview, and open it once. Do not generate empty lesson pages for untaught nodes. Update `overview.html` whenever position or evidence state changes, but do not reopen it after every answer unless the user asks.

## Choose the Teaching Mode

Use evidence from the learner profile, prior conversation, supplied materials, and the user's wording.

| Mode | When | Default sequence |
|---|---|---|
| `first-exposure` | The learner has not studied the material or familiarity is unknown | overview → teach → worked example → check → application |
| `familiar` | The learner has read or used the material before | brief diagnostic → targeted teaching → application |
| `review` | The learner is resuming demonstrated knowledge | retrieval → feedback → concise reteaching if needed |

When uncertain, choose `first-exposure`. Do not make the learner prove ignorance through a quiz.

## Build Verified Knowledge

When the user supplies files, URLs, notes, books, or course materials:

1. Treat them as the primary context for scope, terminology, and the user's goal—not as automatically correct or current.
2. Read [references/source-policy.md](references/source-policy.md) before researching or reconciling sources.
3. Extract the material's thesis, structure, prerequisites, examples, version/date context, and questionable claims.
4. Supplement it with current high-trust sources when information is time-sensitive, incomplete, disputed, or industry-specific.
5. Teach the verified synthesis. Explicitly identify material that is outdated or context-dependent.

Never silently replace an internal policy, course convention, or project-specific rule with a public generalization. Teach both contexts when both matter.

## Start With the Whole

Before the first lesson, show a roadmap of 3–7 meaningful knowledge nodes. Keep it understandable rather than exhaustive. Persist the same node IDs, titles, dependencies, and current-position marker in `course.md`, `overview.html`, and lesson navigation.

Use this compact format:

```markdown
## Learning map
1. {foundation}
2. {mechanism}
3. {application}
4. {limits and tradeoffs}

You are here: 1 — {current concept}
Destination: {observable ability tied to the learner's goal}
```

At the start of each new concept, include a short anchor:

```markdown
Map: {A} → **{current}** → {C} → {D}
This concept matters because: {one sentence}
This lesson will enable you to: {observable outcome}
```

Show the fuller roadmap again after 2–3 concepts, whenever the learner seems disoriented, or when they ask for the big picture.

## Teach Before Asking

Read [references/teaching-loop.md](references/teaching-loop.md) before constructing the first lesson or changing teaching mode.

For first exposure, teach each concept in this order. Write or update the node's HTML micro-lesson after the complete example and before asking the understanding check:

1. **Mental model** — Explain what it is, why it exists, and how it connects to the roadmap.
2. **Mechanism** — Explain how it works, including important boundaries or tradeoffs.
3. **Worked example** — Demonstrate one complete example without blanks or hidden steps.
4. **Understanding check** — Ask one open question that requires explanation, prediction, comparison, or transfer.
5. **Application** — When useful, give one small task tied to the learner's real goal.
6. **Recap** — State what changed in the learner's understanding and where the next concept sits.

Do not reduce initial teaching to definitions. Build a usable causal or procedural model.

Every generated lesson must remain useful without the chat history. Include its place in the whole, objective, mental model, mechanism, complete example, one understanding check with a hidden answer or guidance block, recap, primary sources, and previous/overview/next navigation. When later feedback corrects or deepens the explanation, update the same lesson page rather than creating a competing version.

## Question Budget

- Ask no more than one diagnostic question before showing the initial roadmap.
- Default to one understanding check per concept and one application task only when it adds evidence.
- Do not spend two consecutive assistant turns only asking questions; provide new explanatory content.
- Use multiple choice only for genuine discrimination between close alternatives. Require the learner's reason; a selected option alone is not mastery evidence.
- If the learner is wrong or says "I don't know", scaffold once. If the gap remains, explain it directly with a simpler example.
- Never turn explanations into fill-in-the-blank chains.
- Let the learner request `more detail`, `give me the answer`, `show the whole map`, `skip this`, `practice more`, or `quiz me`.

## Feedback and Mastery

Respond to the learner's evidence:

| Evidence | Response |
|---|---|
| Correct with a sound explanation | Confirm the mechanism briefly and move to application or the next concept |
| Correct choice without sound reasoning | Explain the missing mechanism; do not mark it mastered |
| Partially correct | Preserve the correct part, teach the missing part, then use one fresh example |
| Incorrect | Identify the likely gap, scaffold once, then teach directly if needed |
| "I don't know" | Teach the missing prerequisite immediately; do not ask a chain of smaller guesses |

Track mastery with evidence states instead of invented percentages:

- `introduced` — received an explanation and example
- `can-explain` — explained the mechanism in their own words
- `can-apply` — succeeded on a new application
- `durable` — recalled or applied it correctly after spacing

Advance when the next concept is learnable, not only when every edge case is perfect. Revisit non-blocking gaps later.

## Learner Profile and Course State

Create and update the learner profile automatically; do not interrupt teaching to request confirmation. Read [references/state-format.md](references/state-format.md) before creating or updating state.

Record only evidence-backed observations. Distinguish preferences from ability, and revise stale conclusions. Useful profile signals include:

- prior knowledge and demonstrated skills
- preferred explanation depth and examples
- tolerance for questions and practice
- desired frequency of roadmap re-anchoring
- recurring, confirmed conceptual gaps
- topics and terminology already mastered

Do not infer personality, intelligence, motivation, or psychological traits from isolated answers.

## Retrieval, Spacing, and Interleaving

Use desirable difficulty only after knowledge has been acquired:

- Retrieval practice tests previously taught material; it does not replace first instruction.
- Spaced review targets concepts with prior evidence of understanding.
- Interleaving mixes already-learned, confusable skills during application practice.
- Failed retrieval triggers concise reteaching, not an extended interrogation.

Limit review to the most relevant or overdue concepts so it does not obscure the current lesson's big picture.

## Visuals and Artifacts

The HTML overview and per-node micro-lessons are always required. Other diagrams, tables, reference sheets, or interactive artifacts remain optional and should be created only when they materially improve understanding or later review.

- Use an inline SVG or accessible HTML/CSS dependency map for the full overview.
- Use a flow or worked trace for mechanisms.
- Use a comparison table for confusable concepts.
- Keep the roadmap and current-position marker consistent across artifacts.
- Reuse the shared course stylesheet and keep pages readable, printable, mobile-friendly, and free of required remote dependencies.
- Artifact generation must not delay the chat lesson indefinitely; if browser opening fails, preserve the files and continue.

## Pre-Delivery Check

Before ending a teaching turn, verify:

- The learner can see the current concept's place in the whole.
- Unfamiliar material was taught before it was tested.
- The response contains at most one new understanding question.
- Any current or disputed claim is source-backed.
- A correct guess was not mistaken for deep understanding.
- The next step follows from the learner's demonstrated state and mission.
- `overview.html` and the current lesson exist, link to each other, and reflect the same current node as `course.md`.
- The required browser-open attempt was made at course creation or when a new node lesson was generated.
