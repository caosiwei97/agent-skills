# Interactive lesson

Animation-first, prose-second. The main view is a sequence swimlane driven by the lesson's `sequence` spec and the engine events: participant boxes on lifelines, message arrows drawn step by step (play/step/reset), step numbers, and a result arrow with outcome and summary. Long prose lives in a collapsed "why" section, not in the main flow.

Include a normal path and a changed condition, plus a side-by-side compare mode that runs two conditions through the same engine and highlights the differing state fields. Object state cards flash changed fields per step (old value struck through); an injected failure must change the computed result and reveal the protected invariant. Revealing prepared paragraphs alone is not mechanism execution. Show concrete request/response and affected data, plus a transfer question with explanatory feedback.

Standalone HTML embeds all CSS/data/logic with no imports, CDN, external fonts, assets or network. Works from disk. Escape embedded JSON including < and U+2028/U+2029. Use textContent for source text; never inject untrusted text into innerHTML.

Allow document scrolling, wrap long paths and constrain horizontal scroll to code. Use semantic native controls, labels, visible focus, adequate contrast, live result status and more than color to signal state. Prose uses readable type; monospace is for data/code. Match the visual context instead of forcing a dark editor theme. Respect reduced motion.

Reset clears results, step position and quiz feedback. Repeat runs must not leak timers/listeners or stale state. Prefer deterministic stepping to long animations.
