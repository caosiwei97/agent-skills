import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const c = JSON.parse(await readFile("course.json", "utf8"));
assert.ok(c.title && c.status && c.limitations);
assert.ok(c.lessons.length);
const ids = new Set(c.lessons.map((l) => l.id));
assert.equal(ids.size, c.lessons.length);
const manifest = JSON.parse(await readFile("dist/build-manifest.json", "utf8"));
const css = await readFile("site/style.css", "utf8"),
  app = await readFile("site/app.js", "utf8"),
  engine = await readFile("cases/lib/engine.mjs", "utf8");
assert.equal(
  manifest.digest,
  createHash("sha256")
    .update(JSON.stringify(c) + css + app + engine)
    .digest("hex"),
  "Build is stale; run build",
);
const visited = new Set(),
  visiting = new Set();
function visit(id) {
  assert.ok(!visiting.has(id), "Cyclic prerequisite: " + id);
  if (visited.has(id)) return;
  visiting.add(id);
  const l = c.lessons.find((x) => x.id === id);
  assert.ok(l, "Unknown prerequisite: " + id);
  for (const p of l.prerequisites) visit(p);
  visiting.delete(id);
  visited.add(id);
}
for (const id of ids) visit(id);
for (const l of c.lessons) {
  assert.match(l.id, /^\d{2}-[a-z0-9-]+$/);
  for (const k of [
    "title",
    "group",
    "question",
    "goal",
    "story",
    "mechanism",
    "workedExample",
    "limitations",
  ])
    assert.ok(typeof l[k] === "string" && l[k].trim(), l.id + ":" + k);
  assert.ok(
    l.sources.length && l.inputs.length && l.steps.length && l.tables.length,
  );
  assert.ok(l.experiments.length >= 2);
  assert.ok(
    new Set(l.experiments.map((e) => e.expected)).size >= 2,
    "Need a changed outcome",
  );
  for (const id of l.prerequisites) assert.ok(ids.has(id) && id !== l.id);
  assert.ok(l.quiz.choices.length >= 2);
  assert.equal(l.quiz.feedback.length, l.quiz.choices.length);
  assert.ok(l.quiz.correct >= 0 && l.quiz.correct < l.quiz.choices.length);
  assert.ok(Number.isInteger(l.quiz.correct));
  assert.ok(l.quiz.question);
  assert.ok(l.quiz.feedback.every((x) => typeof x === "string" && x.trim()));
  assert.ok(l.sources.every((s) => s.label && s.ref));
  assert.ok(l.api.method && l.api.path && l.api.request && l.api.response);
  assert.equal(new Set(l.inputs.map((f) => f.key)).size, l.inputs.length);
  for (const f of l.inputs) {
    assert.ok(f.key && f.label && f.options.length >= 2);
    assert.equal(new Set(f.options.map((o) => o.value)).size, f.options.length);
  }
  for (const e of l.experiments)
    for (const field of l.inputs)
      assert.ok(
        field.options.some((o) => o.value === e.input[field.key]),
        l.id + ": invalid experiment input",
      );
  for (const name of [
    "knowledge.md",
    "index.mjs",
    "mindmap.md",
    "diagram.mmd",
    "interactive.html",
  ])
    assert.ok((await readFile("cases/" + l.id + "/" + name, "utf8")).trim());
  const p = spawnSync(process.execPath, ["cases/" + l.id + "/index.mjs"], {
    encoding: "utf8",
    timeout: 5000,
    maxBuffer: 2e6,
  });
  assert.equal(p.status, 0, l.id + ": " + p.stderr);
  const standalone = await readFile(
    "cases/" + l.id + "/interactive.html",
    "utf8",
  );
  assert.ok(
    !/<(?:script|link|img)[^>]+(?:src|href)\s*=\s*["']/i.test(standalone),
  );
  const article = await readFile("cases/" + l.id + "/knowledge.md", "utf8"),
    map = await readFile("cases/" + l.id + "/mindmap.md", "utf8");
  assert.equal(
    map.trim(),
    article
      .split("\n")
      .filter((s) => /^#{1,6} /.test(s))
      .join("\n"),
  );
}
console.log(
  JSON.stringify({
    lessons: c.lessons.length,
    experiments: c.lessons.reduce((n, l) => n + l.experiments.length, 0),
    cli: "passed",
    standalone: "embedded",
    mermaid: "exported; parser verification separate",
  }),
);
