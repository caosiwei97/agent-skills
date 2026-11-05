import { readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const course = JSON.parse(await readFile("course.json", "utf8"));
const args = process.argv.slice(2);
let only = null,
  dry = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--only") {
    only = args[++i];
    if (!only) throw Error("--only needs a lesson ID");
  } else if (args[i] === "--dry-run") dry = true;
  else throw Error("Unknown option: " + args[i]);
}
if (only && !course.lessons.some((l) => l.id === only))
  throw Error("Unknown lesson: " + only);
if (dry) {
  console.log(
    JSON.stringify({
      projectRoot: root,
      caseIds: course.lessons
        .filter((l) => !only || l.id === only)
        .map((l) => l.id),
      writes: false,
    }),
  );
  process.exit(0);
}
if (only) {
  const previous = JSON.parse(await readFile("dist/course.json", "utf8"));
  for (const l of course.lessons.filter((l) => l.id !== only)) {
    if (
      JSON.stringify(previous.lessons.find((p) => p.id === l.id)) !==
      JSON.stringify(l)
    )
      throw Error("Unselected lesson changed; run a full build: " + l.id);
  }
}
const css = await readFile("site/style.css", "utf8"),
  app = await readFile("site/app.js", "utf8"),
  engine = await readFile("cases/lib/engine.mjs", "utf8");
const sharedDigest = createHash("sha256")
  .update(css + app + engine)
  .digest("hex");
if (only) {
  const previous = JSON.parse(
    await readFile("dist/build-manifest.json", "utf8"),
  );
  if (previous.sharedDigest !== sharedDigest)
    throw Error("Shared runtime changed; run a full build");
}
if (
  /^\s*import\s/m.test(engine) ||
  (engine.match(/^export\s/gm) || []).length !== 1 ||
  !/^export function simulate\(/m.test(engine)
)
  throw Error(
    "Portable engine must be self-contained and export only function simulate",
  );
const safe = (value) =>
  JSON.stringify(value)
    .replaceAll(String.fromCharCode(60), String.fromCharCode(92) + "u003c")
    .replaceAll(String.fromCharCode(0x2028), String.fromCharCode(92) + "u2028")
    .replaceAll(String.fromCharCode(0x2029), String.fromCharCode(92) + "u2029");
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const inlineScript = (source) =>
  source.replace(/<\/script/gi, "<" + String.fromCharCode(92) + "/script");
const metadata = (value) =>
  String(value)
    .replaceAll("*/", "* /")
    .replaceAll("\n", " ")
    .replaceAll("\r", " ");
const html = (data, standalone) =>
  '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
  escape(data.title) +
  "</title><style>" +
  css +
  '</style></head><body><div id="app"></div><script type="module">const COURSE=' +
  safe(data) +
  ";const STANDALONE=" +
  standalone +
  ";" +
  inlineScript(engine.replace(/export\s+(?=function\s+simulate)/, "")) +
  "\n" +
  inlineScript(app) +
  "<" +
  "/script></body></html>";
for (const l of course.lessons)
  if (!/^\d{2}-[a-z0-9-]+$/.test(l.id)) throw Error("Invalid lesson id");
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", html(course, false));
for (const l of course.lessons) {
  const dir = resolve("cases", l.id);
  await mkdir(dir, { recursive: true });
  if (only && l.id !== only) {
    await cp(dir, resolve("dist/cases", l.id), { recursive: true });
    continue;
  }
  const article =
    "# " +
    l.title +
    "\n\n" +
    l.question +
    "\n\n## 场景\n\n" +
    l.story +
    "\n\n## 关键规则\n\n" +
    l.mechanism +
    "\n\n## 条件变化\n\n" +
    l.workedExample +
    "\n\n## 数据关系\n\n" +
    (l.relationships || l.tables.join(" → ")) +
    "\n\n## 验证边界\n\n" +
    l.limitations +
    "\n\n## 来源\n\n" +
    l.sources.map((s) => "- " + s.label + "：" + s.ref).join("\n") +
    "\n";
  await writeFile(resolve(dir, "knowledge.md"), article);
  await writeFile(
    resolve(dir, "mindmap.md"),
    article
      .split("\n")
      .filter((x) => /^#{1,6} /.test(x))
      .join("\n") + "\n",
  );
  const label = (s) =>
    s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\n", " ");
  await writeFile(
    resolve(dir, "diagram.mmd"),
    "flowchart TD\n" +
      l.steps.map((s, i) => "  S" + i + '["' + label(s) + '"]').join("\n") +
      "\n" +
      l.steps
        .slice(1)
        .map((s, i) => "  S" + i + " --> S" + (i + 1))
        .join("\n") +
      "\n",
  );
  await writeFile(
    resolve(dir, "index.mjs"),
    "/**\n * @title " +
      metadata(l.title) +
      "\n * @group " +
      metadata(l.group) +
      "\n * @description " +
      metadata(l.goal) +
      '\n */\nimport assert from "node:assert/strict";\nimport { simulate } from "../lib/engine.mjs";\nconst cases=' +
      safe(l.experiments) +
      ";\nfor(const c of cases){const r=simulate(" +
      safe(l.id) +
      ",c.input);assert.equal(r.outcome,c.expected,c.label);assert.ok(r.events.length>0);assert.ok(r.checks.length>0);for(const check of r.checks)assert.equal(check.pass,true,check.name);console.log(JSON.stringify({case:c.label,input:c.input,result:r},null,2));}\n",
  );
  await writeFile(
    resolve(dir, "interactive.html"),
    html({ ...course, lessons: [l] }, true),
  );
  await cp(dir, resolve("dist/cases", l.id), { recursive: true });
}
await cp("cases/lib", "dist/cases/lib", { recursive: true });
await writeFile("dist/course.json", JSON.stringify(course, null, 2));
const digest = createHash("sha256")
  .update(JSON.stringify(course) + css + app + engine)
  .digest("hex");
await writeFile(
  "dist/build-manifest.json",
  JSON.stringify(
    { digest, sharedDigest, lessonIds: course.lessons.map((l) => l.id) },
    null,
    2,
  ),
);
console.log("Built " + course.lessons.length + " lessons into dist/");
