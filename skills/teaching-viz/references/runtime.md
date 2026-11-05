# Runtime and packaging

Default runtime is the bundled Astro + React + Ant Design site starter (`assets/site`) — the reference agent-loop-demo UI. Content is data: `course.json` + `cases/` are loaded by the build-time content collections; the frontend needs no per-course edits.

Commands in a scaffolded course: `pnpm install` once, `pnpm dev` (dev server), `pnpm build` (static dist), `pnpm preview` (serves dist with COOP/COEP headers), `node tools/render-cases.mjs` (regenerate case files from course.json), `node tools/validate.mjs` (offline CLI validation).

WebContainer (代码 tab in-browser execution) requires SharedArrayBuffer, so production servers must send COOP/COEP headers — `pnpm preview` and the bundled `serve.json` do; a plain static server without those headers breaks the run button (other tabs still work). Case scripts declare extra npm deps via course.json `runtimeDependencies`; empty means no `npm install` at run time.

The template ships with a sample case (`cases/01-atomic-change`); replace it with real course content. Scaffold refuses nonempty output. `tools/render-cases.mjs` rewrites the five generated files per lesson; keep authored extras outside those names.

Keep private course data out of the public skill repository. Package declared deliverables only, excluding secrets, Git metadata and process receipts.
