# Validation

1. Static: required fields, unique slugs, prerequisite references, syntax and standalone external-resource checks.
2. Execution: every CLI and experiment finishes within bounded timeout, expected outcomes match and named invariants pass. Deliberately wrong outcomes/assertions must fail validation.
3. Build: production output exists and matches source, standalone HTML embeds current engine and data.
4. Browser: production site, changed inputs, step/run/reset, quiz feedback, direct links/reload, desktop/mobile/keyboard, console/network errors and standalone files from disk.
5. Teaching: a fresh reviewer solves normal and unseen cases, explains the rule and identifies simulation limits. Save failed tasks, not just quality scores.

The portable graph is an explicit step graph, not a Mermaid renderer. Validate Mermaid exports with a real parser when available, otherwise report unparsed. Mindmap headings match knowledge headings.

Record commands, exit codes, source identity, viewports, screenshots and limits. File existence/syntax is not browser execution or learning-effect evidence. Recheck affected behavior after repair.

Keyboard acceptance means continuity: execute two steps using Enter, change a select and reset, then continue without traversing from the page header. Visual review must check that business objects and relationships reveal the mechanism, not just repeated generic forms.
