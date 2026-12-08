---
name: teaching-viz
description: Turn documents and system designs into progressive interactive lessons, executable simulations and a locally runnable teaching site. Use for 教学可视化、分步理解方案、可运行教学案例、做成教学站、生成课程、interactive lessons, executable simulations or a teaching site from docs.
metadata:
  category: learning-and-explanation
  version: "1.0.0"
---

# Teaching Viz

IRON LAW: A green build and passing CLI are not teaching evidence — every "学会了" claim must point to a browser-executed interaction or an independently solved learner task. Never present a proposed API or table as shipped.

```
Teaching Viz Progress:

- [ ] 1. 建立教学任务 ⛔ 源文档未读、状态未标（提案/已实现）前不开工
  - [ ] 1.1 推断来源路径、学习者问题、输出位置（推断不足再问）
  - [ ] 1.2 逐课记录来源 section/line 引用；来源文件保持只读
  - [ ] 1.3 课程大纲展示给用户（已获自主生成/修订授权则跳过确认门）
- [ ] 2. 选定运行时
  - [ ] 2.1 读 [runtime.md](references/runtime.md)；默认 assets/site 模板（agent-loop-demo 同款 UI）
  - [ ] 2.2 scaffold 到空目录；无共享库写入、无真实凭据、无业务副作用
- [ ] 3. 编写课程 ⚠️ 大纲未确认且未获生成授权前，不写课程文件
  - [ ] 3.1 course.json：lessons + sequence + api + db + views（字段见 content-spec）
  - [ ] 3.2 cases/lib/engine.mjs：simulate(lessonId,input) 确定性引擎
  - [ ] 3.3 知识点文章按 ez-explain 工作流原创写作（intro 场景 + points 每知识点一节）
  - [ ] 3.4 node tools/render-cases.mjs 生成五件套
- [ ] 4. 验证行为与学习效果 ⚠️ 浏览器验证完成前不交付
  - [ ] 4.1 node tools/validate.mjs 全绿（含每个实验 CLI 运行）
  - [ ] 4.2 pnpm build && 真实浏览器逐课走查（读 [validation.md](references/validation.md)）
  - [ ] 4.3 独立审查（被要求时）：真实站点 + 学习者任务，保存发现
- [ ] 5. 交付
  - [ ] 5.1 运行中 URL、源码、构建产物、启动命令、已知限制
  - [ ] 5.2 pnpm preview 验证构建目录（COOP/COEP 头）
```

## 1. 建立教学任务

Infer source paths, learner needs and output location from the conversation before asking. Organize by prerequisite and learner question, not mechanically by Markdown headings. Every lesson needs a concrete situation, a question the learner can answer afterward, one principal mechanism, a normal path, a changed condition, computed results, a causal explanation and a transfer question with feedback. --dry-run is analysis only: no writes, clone or installation.

## 2. 选定运行时

Read [runtime.md](references/runtime.md). Default: the bundled Astro starter in `assets/site` — the reference agent-loop-demo UI. Content plugs in through `cases/` and `course.json`; the frontend loads them at build time, no UI code changes per course. Case scripts are dependency-free ESM by default; declare extra npm deps in course.json `runtimeDependencies` only when the topic truly needs them. Do not force an Agent Loop or AI SDK onto unrelated subjects. Never remove an existing .git or replace a nonempty output directory. No live LLM calls, secrets, business writes or shared database access in teaching simulations.

## 3. 编写课程

Read [content-spec.md](references/content-spec.md) (data fields), [index-mjs-spec.md](references/index-mjs-spec.md) (executable-case rules) and [interactive-html-spec.md](references/interactive-html-spec.md) (animation rules). Follow the working schema in assets/site/course.json.

Every lesson carries a `sequence` spec (actors + per-event-message routes keyed by engine event titles) driving both the static sequenceDiagram (common prefix factored, branches as alt/else) and the animated swimlane — author it from the real interaction order, not from headings. The 接口 and 数据库 tabs carry the concrete request/response payloads and touched table designs from the authoritative documents, proposal status visible. Tabs are dynamic via lesson `views` (defaults: all on except `code`; enable code only when learners must read/run the case source; knowledge tab always first; an enabled tab's data must exist).

Knowledge articles follow the ez-explain workflow (load `$ez-explain:SKILL.md` behavior) with technical-detail fidelity: each `points` section leads with a real-world case from the actual system (concrete request/response fragments, field names like `publishedReleaseId`/`grantApplicationIds`, status codes like 201/409/400, constraints), explains the mechanism in accurate terms (transaction recheck, typed FK, generation, idempotency key), and only then adds one short analogy paragraph as intuition aid (`直觉上，这就像X——X对应Y`) that names the mapping. Field names, status codes, constraints and values must survive the rewrite; an article whose main body is analogy instead of real cases is rejected. intro scene of 2–3 paragraphs, one section per knowledge point (3–5 paragraphs), fresh wording sharing no sentence with the source docs, 验证边界/来源 kept. interactive.html is animation-first, not prose-first: swimlane arrows drawn step by step, state cards flashing changed fields, side-by-side compare for two conditions, prose folded away. An injected failure must change the computed result and reveal the protected invariant; an in-memory transaction illustrates a rule, not PostgreSQL concurrency correctness.

Generate per lesson via `node tools/render-cases.mjs`; regenerate selectively with --only. Use stable ASCII slugs.

## 4. 验证行为与学习效果

Read [validation.md](references/validation.md). Beyond CLI green: check input changes, reset, repeated runs, quiz feedback, keyboard continuity, narrow screens in a real browser; verify each lesson's sequenceDiagram actually renders in the 流程图 tab and the 交互演示 animation tracks the engine steps. State untested capabilities honestly. Independent review = fresh reviewer solves a normal case and an unseen variant and explains the causal rule; feed general failures back into the skill/starter.

## 5. 交付

Deliver a running local URL, source project, built site, standalone HTML, commands and evidence with known limits. Use host-managed persistent services; check existing listeners before starting duplicates. The site needs `pnpm install` once; WebContainer boots from the network and Monaco loads from a CDN, other views work offline; standalone interactive.html opens from disk. Localhost is local delivery, not public hosting; publishing private source material requires authorization.

## Anti-Patterns

- **文字稿冒充交互**：下拉+折叠+长文不是交互演示；没有逐步动画、状态联动和条件对比就是退稿。
- **构建绿=教会了**：validate/build 通过只证明代码跑得动；教学证据只在浏览器交互或独立解题里。
- **提案当已实现**：新增 API/表必须带提案标记；任何"已支持"表述要能指向真实代码。
- **机械拆课**：按文档标题切课、每课同构列表；课程按前置依赖和学习问题组织。
- **模板漂移**：改 assets/site 的 UI 皮肤而不经参考对比；配色/布局以 agent-loop-demo 为准。
- **代码 Tab 默认开**：教学课程默认不展示源码；views.code 只在需要读/跑代码时显式开。
- **Mermaid 导出当渲染**：.mmd 文件存在不等于图可见；必须在浏览器里渲染出来才算。
