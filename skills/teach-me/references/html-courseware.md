# HTML Courseware

Use this reference whenever creating, resuming, or advancing a `teach-me` course.

## Artifact Contract

Treat HTML as the durable course interface:

- `overview.html` is the landing page and full knowledge map.
- `lessons/NNNN-{concept-slug}.html` is one short, self-contained micro-lesson per taught node.
- `assets/course.css` is copied from this Skill's `assets/course.css` when a course is initialized or when the bundled stylesheet has materially improved.
- `course.md` is the source of truth for node IDs, dependencies, state, current position, and lesson paths.

Use stable four-digit numbering based on roadmap order. Never renumber existing lessons. Planned nodes without a lesson remain visible but disabled in the overview.

## Overview Page

Make the learner understand the whole in under a minute. Include:

1. Topic, concrete mission, and observable destination.
2. A visible dependency graph of all 3–7 nodes. Use inline SVG for non-linear graphs; a connected HTML/CSS path is acceptable for a simple linear course.
3. Directed connections, not merely a grid of unrelated cards.
4. Node state using both text and color: `planned`, `introduced`, `can-explain`, `can-apply`, or `durable`.
5. A strong `You are here` marker and a short explanation of why the current node matters.
6. Links to generated lesson pages. Keep untaught nodes non-clickable and label them as planned.
7. A compact source/freshness note and last-updated timestamp.

Each lesson card or SVG node must have an accessible text equivalent. Avoid relying on hover, color, or animation alone.

## Micro-Lesson Page

Keep one page focused on one knowledge node and one tangible win. It must stand alone without chat history and contain:

1. Breadcrumb: full overview → current node.
2. `Where this fits`: immediate prerequisites, downstream nodes, and current course position.
3. `You will be able to`: one observable outcome.
4. Mental model and mechanism in plain language.
5. One complete worked example with no missing steps.
6. A two-prompt checkpoint: one mechanism/explanation prompt and one transfer/application prompt. Put each answer, rubric, or guidance block in its own collapsed `<details>` element so review remains effortful but never becomes a guessing trap.
7. A concise recap and common boundary or misconception.
8. Primary sources linked next to the claims they support.
9. Previous, overview, and next navigation. Link `next` only after that lesson exists.

Update the same page when feedback adds a correction, better example, or durable insight. Preserve the taught explanation; do not replace it with a bare score report.

## Paths and Styling

- Link `overview.html` to `assets/course.css`.
- Link lesson pages to `../assets/course.css`.
- Use only relative links inside the course so the directory remains portable.
- Use semantic HTML, UTF-8, a viewport meta tag, a descriptive `<title>`, visible keyboard focus, and valid heading order.
- Keep scripts optional. Do not require a CDN, remote font, framework, or network connection to read the course.
- Ensure printing produces a clean lesson without navigation clutter.

## Generate, Verify, and Open

Before asking the first understanding question:

1. Write the overview and current lesson.
2. Confirm that both files exist and that their relative links resolve.
3. Confirm the overview and `course.md` name the same current node.
4. Attempt to open the pages with absolute paths:
   - macOS: `open "/absolute/path/overview.html" "/absolute/path/lessons/0001-node.html"`
   - Linux: run `xdg-open` once per file.
   - Windows PowerShell: run `Start-Process` once per file.
   - When an app/browser-control tool is available, it may be used instead.
5. If the environment requires approval, request it. If opening fails, report that briefly and provide clickable absolute file links while continuing the lesson.

On later nodes, open only the newly generated lesson. Update the overview silently after answer rounds; reopen it only on request or at a major course milestone.
