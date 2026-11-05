# Runtime and packaging

The portable starter needs Node 18+; scaffolding needs Python 3. No npm install or framework is required. tools/build.mjs generates dist and the five per-case artifacts. server.mjs serves dist on 127.0.0.1, rejects traversal/symlink escapes, supports GET/HEAD with explicit MIME types and never executes submitted code.

npm start serves the production build. npm run build and npm run validate are offline commands. PORT selects another port; report address-in-use errors. Scaffold refuses nonempty output. Build replaces only generated output; keep authored files outside generated paths.

Keep private course data out of the public skill repository. Package declared deliverables only, excluding secrets, Git metadata and process receipts.

For optional Astro, inspect package/loader/WebContainer hook/actual tabs and embedding policies. Preserve lockfiles, pin template commit and record adaptations. Do not assume mutable main templates implement advertised features.
