---
name: teach-me
description: "开展持续的一对一个性化教学：先用学习情境和真实能力样本校准起点，再以全貌导航、最小讲解、一次一个的问题、反例纠偏和真实应用建立可验证的理解，并生成可离线复习的 HTML 全览与节点小课。Use when the user explicitly asks to learn a topic systematically, be tutored step by step, build a learning path, or turn supplied materials into an ongoing course with reviewable HTML artifacts; trigger on 'teach me', '系统教我', or /teach-me. Do not use for one-off explanations, factual answers, summaries, or standalone HTML/visual generation."
metadata:
  category: learning-and-explanation
  version: "1.0.0"
---

# Teach Me

INTAKE LAW / 摸底铁律：新课程不得在首次请求的同一轮定稿知识地图或开始讲课。先取得学习情境，并至少等待学习者回答一道贴近目标的能力样本；画像、自述、职位和“零基础”都不能替代本次作答。

IRON LAW / 教学铁律：首次接触先给足以推理的最小讲解或示例，再一次只问一道题。不得让学习者猜未教过的知识，也不得用连续考试代替教学。

PACING LAW / 节奏铁律：默认一个助手回复只承载一个认知动作。凡本回复包含新的讲解、纠偏、例子、图、总结或需要阅读的产物，就不得同时提出能力题；改为写入 `awaiting-ready`，用普通文本请学习者看完后回复“继续”或直接提问，并立即等待。只有学习者明确表示准备好后，下一回复才单独提出一道能力题，写入 `awaiting-answer` 并再次等待。

WAIT LAW / 等待铁律：已读确认、能力题和小节选择都没有学习超时。必须把待处理提示写入 `pending_prompt` 和“待处理交互”，不得设置自动选择、自动继续或因经过时间、工具超时、会话恢复而清空它。新消息到达时先按持久化状态解释；即使回答很晚，也先处理待答题，再考虑原计划。

EVIDENCE LAW / 证据铁律：未同时获得可靠的机制解释、辨别或预测证据，以及未见情境中的应用证据，不得把节点标成 `can-apply` 或进入下一节点。自述、猜对、提示后的复述和自信都不能独立晋级。

SECTION GATE LAW / 小节闸门：节点达到 `can-apply` 后，先更新课程状态与小课，再总结证据并询问是否还有疑问；同一回复不得开始下一节点。把课程写成 `awaiting-section-choice`，只有学习者明确表达继续意图后，下一轮才切换节点。疑问暴露证据缺口时退出闸门，继续当前节点并按需降级。

INTERACTION LAW / 交互铁律：开放式能力题和已读确认默认使用普通文本。小节收口时，只有运行时提供带自由文本入口、不会自动解决且不会过期的结构化提问工具，才用它显示“没有，继续下一节 / 暂停并保存”；否则使用普通文本。不得把学习选择伪装成外部动作审批，也不得把开放式能力题改成暗示答案的选项。

ARTIFACT LAW / 产物铁律：HTML 是持久化与复习界面，不是实时教学主流程。先在对话中完成摸底，再生成定制全览；小课只在阶段晋级、暂停、重要纠偏或明确请求时更新。

PRIVACY LAW / 隐私铁律：学习画像和课程状态只从当前工作区的 `teach-me/` 目录读取和写入。永远不要在 Skill 安装目录读取、创建或分发 `learner-profile.md`。

PRESENTATION LAW / 表达铁律：用户可见内容跟随学习者的主要语言。先用日常语言讲清“谁做什么、为什么、结果怎样”，再给术语和源码证据；复杂关系先选对图，简单事实不强行配图。

## 工作流程

```text
Teach-Me 进度：

- [ ] 第 1 步：恢复上下文
  - [ ] 只从当前工作区读取画像、课程状态和已有小课
  - [ ] 区分 reported、observed 和 demonstrated
- [ ] 第 2 步：开课摸底 ⛔ BLOCKING
  - [ ] 补齐现实用途、可观察终点和会改变路线的约束
  - [ ] 一次提出一道解释、预测、辨别或操作型能力样本
  - [ ] 等待至少一次真实作答；回答前不定稿路线
- [ ] 第 3 步：建立可信知识
  - [ ] 读取用户提供的全部资料
  - [ ] 对时效、冲突和关键主张查找当前权威来源
- [ ] 第 4 步：定制全貌 ⛔ BLOCKING
  - [ ] 根据作答建立 3–7 个可独立验证的节点及依赖
  - [ ] 记录摸底实际改变的起点、例子、深度或练习
  - [ ] 初始化课程并生成全览；不得使用通用占位路线
- [ ] 第 5 步：问题驱动教学
  - [ ] 讲解回合只给一个最小模型、例子或图，然后写入 awaiting-ready 并等待
  - [ ] 学习者明确继续后，提问回合只给一道开放式能力题，写入 awaiting-answer 并等待
  - [ ] 反馈回合回应具体思路；若含新信息，再回到 awaiting-ready，不在同一回复追问
- [ ] 第 6 步：证据与应用
  - [ ] 收集机制、辨别或预测、迁移应用等独立证据
  - [ ] 用 2–5 分钟真实小任务检验应用
  - [ ] 同步状态、证据、全览和小课
- [ ] 第 7 步：小节收口 ⛔ BLOCKING
  - [ ] 达到 can-apply 后写入 awaiting-section-choice、pending_node 和 pending_prompt
  - [ ] 总结本节并询问是否还有疑问，然后等待
  - [ ] 用户继续后才切换节点；暂停或疑问按状态规则处理
  - [ ] 运行课程校验
```

## 引用路由

同一会话中已完整读取且版本未变化的引用不必重复加载。

| 任务 | 完整读取 |
|---|---|
| 新建、迁移、恢复或校验课程 HTML | [HTML 课程规范](references/html-courseware.md) |
| 开始教学、切换模式、反馈或小节收口 | [教学循环](references/teaching-loop.md) |
| 创建、更新或恢复画像与课程状态 | [学习画像与课程状态](references/state-format.md) |
| 编写或重写中文小课 | [通俗教学写作规范](references/plain-language.md) |
| 包含多步、分支、状态、层级或可试错参数 | [图解教学规范](references/visual-explanation.md) |
| 用户提供资料，或事实可能变化、冲突或影响行动 | [来源与时效规范](references/source-policy.md) |

## 课程工作区

```text
{当前工作区}/teach-me/
├── learner-profile.md
└── {topic-slug}/
    ├── course.md
    ├── overview.html
    ├── assets/
    │   ├── course.css
    │   └── course.js
    └── lessons/
        └── NNNN-{concept-slug}.html
```

摸底并定稿路线后初始化：

```bash
python3 "{本 Skill 目录}/scripts/course_tool.py" init "{课程目录}"
```

以 [课程全览模板](assets/overview.template.html) 和 [小课模板](assets/lesson.template.html) 为结构基线生成页面，不得留下占位符。创建或恢复时只使用工作区课程目录，不能把 Skill 根目录当作课程目录。

校验：

```bash
python3 "{本 Skill 目录}/scripts/course_tool.py" validate "{课程目录}" --locale zh-CN
```

查询机械状态映射：

```bash
python3 "{本 Skill 目录}/scripts/course_tool.py" mapping
```

## 教学模式

| 模式 | 使用时机 | 起手 |
|---|---|---|
| `first-exposure` | 没学过或基础未知 | 低压力能力样本 → 最小讲解 → 问题循环 |
| `familiar` | 读过或用过相关内容 | 边界能力样本 → 针对性讲解 → 更早应用 |
| `review` | 恢复已有展示证据 | 回忆或应用 → 补讲 → 新情境再检验 |

不确定时选择 `first-exposure`。只有新的 `demonstrated` 证据可以支持压缩或跳过节点。

每个新节点开始时给短锚点：

```markdown
路线：{A} → **{当前节点}** → {C}
为什么现在学它：{一句话}
学完能做到：{可观察结果}
```

每学习 2–3 个节点、学习者迷失或主动要求时，再展示完整地图。

## 节点与证据

- 一个节点只对应一项可独立验证的能力，并且最多有一页持续更新的小课。
- `planned` 与 `introduced` 不需要小课；`can-explain`、`can-apply` 和 `durable` 必须有小课。
- `can-explain` 需要可靠的机制解释，以及预测、边界、比较或辨别证据。
- `can-apply` 还需要未见情境或真实作品中的应用证据；这是默认小节结束门槛。
- `durable` 只能来自之后的间隔回忆或真实应用，不在首次学习时产生。
- 一个回答可以提供多个维度，但每个维度必须单独登记为 `sound` 证据。
- 一次错误只形成 `candidate` 误解；反例确认或重复出现后才标为 `active`，能解释旧模型为何失效并处理新情境后才标为 `resolved`。
- 百分比只由证据状态机械计算，显示为“阶段进度”，不得称为掌握概率。

## 对话状态

- `teaching`：正在当前节点教学；`current_node` 可以是尚未开始的 `planned` 节点。
- `awaiting-ready`：刚提供讲解、反馈、图或总结，正在等待学习者读完；不得同时留下能力题。
- `awaiting-answer`：已单独提出一道能力题，正在等待回答；问题不会因时间经过或工具事件失效。
- `awaiting-section-choice`：当前节点已达到 `can-apply`，已保存 `pending_node`，正在等待学习者继续、提问或暂停。
- `paused`：本次学习暂停；保留 `pending_prompt`，必要时同时保留 `pending_node`，用于恢复原等待点。
- `completed`：所有节点至少达到 `can-apply`。

恢复课程时先读取状态和待处理交互：`awaiting-ready` 重新提示按自己的节奏阅读；`awaiting-answer` 重述尚待回答的问题；`awaiting-section-choice` 不得自动推进；`paused` 按 `pending_prompt` 类型恢复原等待点。任何运行时超时事件都不能代表学习者已经选择或作答。

## 交付前校验

结束教学回合前确认：

1. 新课程在至少一次摸底作答后才生成最终路线，并记录个性化决定。
2. 本回合只有一个认知动作：含新讲解或反馈时只等待已读，不同时出能力题。
3. 能力题已单独持久化为 `awaiting-answer`，没有超时或自动解决，也没有被讲解、标题、图或选项提前泄露。
4. 状态晋级有对应的 `sound` 证据；自述、提示后复述和查看答案不计入。
5. 当前节点、交互状态、待处理提示、待进入节点、小课路径和全览一致。
6. 小节结束时已停在闸门，没有在同一回复开始下一节点。
7. 页面语言、术语、图型、状态百分比和来源符合对应引用规范。
8. 学习画像只存在于工作区，不在 Skill 安装目录。
9. 校验脚本通过后再交付；失败时先修复。
