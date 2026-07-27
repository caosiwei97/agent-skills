# Learner and Course State

Store state under the current workspace:

```text
teach-me/
├── learner-profile.md
└── {topic-slug}/
    ├── course.md
    ├── overview.html
    ├── assets/
    │   └── course.css
    └── lessons/
        └── 0001-{concept-slug}.html
```

Normalize `{topic-slug}` to lowercase ASCII letters, digits, and hyphens. Remove path separators and traversal tokens. If transliteration is unreliable, use a short safe English topic label or a stable hash suffix.

## Learner Profile

Keep `learner-profile.md` concise and evidence-backed:

```markdown
# Learner Profile

Updated: {timestamp}

## Teaching preferences
- Explanation depth: {concise | balanced | deep}
- Lesson/question balance: {observed preference}
- Roadmap re-anchor cadence: {every concept | every 2–3 concepts | on request}
- Helpful example types: {observed preference}

## Demonstrated foundations
- {knowledge or skill} — Evidence: {what the learner did}

## Baseline snapshots
- {topic} ({date}) — Starting mode/node: {mode/node}; Evidence: {reported | observed | demonstrated}: {brief evidence}

## Confirmed recurring gaps
- {specific conceptual pattern} — Evidence: {at least two observations}

## Active goals
- {topic}: {observable destination}
```

Update preferences when the learner explicitly states them or repeated behavior supports them. Do not convert a momentary error into a stable trait.

## Course State

Use one `course.md` per topic:

```markdown
# Course: {topic}

## Mission
{The learner's concrete goal and relevant constraints}

## Baseline diagnosis
- Mode: {first-exposure | familiar | review}
- Starting node: {node}
- Reported: {relevant self-report or none}
- Observed: {relevant prior conversation/material/work evidence or none}
- Demonstrated: {diagnostic or understanding-check evidence or not yet demonstrated}
- Open uncertainty: {only uncertainty that may change teaching, or none}

## Learning map
| # | Node | Depends on | State | Lesson HTML | Evidence |
|---|---|---|---|---|---|
| 1 | {node} | - | introduced | lessons/0001-{slug}.html | {lesson/example} |

Current position: {module/concept}

## Concept evidence
| Concept | Dimension | Evidence | Quality | Demonstrated | Review after |
|---|---|---|---|---|---|
| {concept} | mechanism | {brief evidence} | sound | {date} | {date} |
| {concept} | transfer/application | {brief evidence} | partial | {date} | {date} |

## Source ledger
{Entries following source-policy.md}

## Confirmed misconceptions
| Concept | Prior model | Corrected model | Evidence |
|---|---|---|---|

## Next lesson
{One concrete next step and why it follows}
```

## Update Rules

- Record evidence, not coverage. Hearing an explanation means `introduced`, not `can-explain`.
- Require evidence from at least two distinct dimensions before advancing a node. Do not pass a node from one evidence dimension; if one rich response contains two dimensions, record them separately.
- Record mechanism/explanation and transfer/discrimination/application separately, even when one rich response contains both.
- Use at most four active checks in one sitting. If evidence is still weak, record the gap and schedule reteaching or review.
- Grant `durable` only from later spaced evidence, never during first exposure.
- Keep `reported`, `observed`, and `demonstrated` evidence distinct. Never promote self-report directly to mastery.
- Revise the baseline and starting node when stronger later evidence contradicts the initial diagnosis.
- Promote a state only after observable evidence.
- Demote or revise stale state when later evidence contradicts it.
- Record a misconception only after a follow-up distinguishes it from a slip or ambiguous wording.
- Keep the current position and next lesson synchronized with the roadmap.
- Keep node numbers, dependencies, state, and lesson paths synchronized across `course.md` and `overview.html`.
- Create a lesson path only when the node has actually been taught. Never link a planned node to an empty page.
- Use dates and review intervals as prompts for later teaching, not as claims that memory is guaranteed.
