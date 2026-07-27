# Source and Freshness Policy

Use this policy whenever the learner supplies material, the topic is industry-specific, or facts may have changed.

## Source Roles

Treat sources by role:

1. **User material** — defines intended scope, local context, terminology, and the material the learner must understand.
2. **Primary authority** — official documentation, standards, laws, specifications, original research, or first-party release notes.
3. **High-quality synthesis** — reputable textbooks, reviews, recognized experts, and well-maintained technical references.
4. **Practitioner evidence** — community discussions, incident reports, field experience, and examples. Use for perspective, not as sole authority for factual claims.

Prefer the highest applicable role. Use practitioner sources to explain tradeoffs or real-world practice, and label them accordingly.

## Research Triggers

Research current sources when any of these is true:

- the user requests current, latest, recommended, safe, or industry-standard information
- the topic involves software versions, APIs, regulations, prices, schedules, policies, standards, or active research
- supplied material has no date/version, is plausibly outdated, or conflicts with another source
- a factual claim is uncertain, high-stakes, disputed, or central to the lesson
- the supplied material omits prerequisites needed for an accurate explanation

For stable fundamentals, do not browse merely to decorate the lesson with links.

## Verification Workflow

1. Identify each source's date, version, audience, jurisdiction, and intended scope when relevant.
2. Extract claims that are time-sensitive, surprising, disputed, or consequential.
3. Check those claims against primary authoritative sources.
4. Classify each material claim:
   - `supported`
   - `outdated`
   - `context-specific`
   - `disputed`
   - `unverified`
5. Build one knowledge map from the verified claims and necessary prerequisites.
6. Preserve meaningful disagreements; do not manufacture false consensus.

## Conflict Rules

- If user material conflicts with a newer official source, teach the current rule and explain the dated rule's original context.
- If user material is an operative internal policy, teach what the organization requires and separately note how public guidance differs.
- If authorities disagree, explain the disagreement, evidence quality, and consequences of each interpretation.
- If verification is impossible, say what remains uncertain and avoid converting it into a confident lesson claim.

## Lesson Citations

- Put citations near the claims they support.
- Prefer direct links to primary sources.
- Cite the user's material by title, section, page, or file path when available.
- Avoid a long bibliography that the lesson never uses.
- Keep a compact source ledger in course state so later lessons can reuse verified sources.

## Source Ledger Entry

```markdown
- {title} — {URL or local path}
  - Role: user material | primary authority | synthesis | practitioner
  - Scope/version: {relevant scope}
  - Used for: {claims or concepts}
  - Status: current | partly outdated | context-specific | disputed
```
