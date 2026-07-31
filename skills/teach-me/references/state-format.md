# 学习画像与课程状态

## 目录

- [存储边界](#存储边界)
- [学习画像](#学习画像)
- [课程状态](#课程状态)
- [轮次等待状态机](#轮次等待状态机)
- [知识节点与证据](#知识节点与证据)
- [小节闸门状态机](#小节闸门状态机)
- [恢复旧课程](#恢复旧课程)

## 存储边界

状态只保存在当前工作区：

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

永远不要从 Skill 安装目录读取、创建或分发 `learner-profile.md`。如果安装目录中出现该文件，把它视为错误的私有状态泄漏，不得用于当前学习者。

`{topic-slug}` 只使用小写 ASCII 字母、数字和连字符，并移除路径分隔符与遍历符号。无法可靠转写时使用简短安全的英文主题名或稳定哈希后缀。

## 学习画像

`learner-profile.md` 保持简短且有证据：

```markdown
# 学习画像

更新时间：{时间}

## 教学偏好
- 主要语言：{zh-CN | 其他 locale}
- 讲解深度：{简洁 | 均衡 | 深入}
- 小课与问题比例：{观察到的偏好}
- 阅读节奏：{默认分回合 | 学习者明确要求的其他节奏}
- 交互方式：{路线与节奏选择是否偏好卡片；开放式能力题始终允许自由回答}
- 回到全貌的频率：{每个节点 | 每 2–3 个节点 | 按需}
- 有帮助的例子类型：{观察到的偏好}
- 已知词汇：{学习者主动使用过且已展示理解的术语；没有则写“尚未确认”}

## 已展示的基础
- {知识或技能} — 证据：{学习者做过什么}

## 起点快照
- {主题}（{日期}）— 模式/节点：{模式/节点}；证据：{reported | observed | demonstrated}：{简述}

## 已确认的重复缺口
- {具体概念模式} — 证据：{至少两次观察}

## 当前目标
- {主题}：{可观察的最终能力}
```

只有用户明确表达或重复行为支持时才更新偏好。一次错误不能变成稳定人格或能力结论。交互偏好不能覆盖教学证据完整性：开放式解释和应用题不得为了卡片样式改成暗示答案的选项。

## 课程状态

每个主题使用一份 `course.md`。frontmatter 同时保存知识位置和对话阶段：

```markdown
---
locale: zh-CN
current_node: n01-foundation
interaction_state: teaching
pending_node: null
pending_prompt: null
---

# 课程：{主题}

## 学习任务
{具体目标、现实用途和约束}

## 开课摸底
- 学习情境：{准备用于什么现实场景}
- 可观察终点：{课程结束时能完成什么具体任务}
- 路线约束：{时间、深度、工具或输出要求；无则写“无”}
- 情境问题与回答：{只保留改变课程设计的信息；初始请求已充分提供则写“由初始请求提供”}
- 能力样本：{问题或任务}
- 样本回答与证据：{回答摘要；标明 reported | observed | demonstrated}
- 个性化决定：{摸底后对起点、节点展开、示例、练习或节奏作出的至少一项调整}

## 起点判断
- 模式：{first-exposure | familiar | review}
- 起始节点：{节点 ID 与名称}
- Reported：{相关自述或“无”}
- Observed：{对话、资料或作品中的间接证据或“无”}
- Demonstrated：{诊断或问题循环中的展示证据，尚无则写“尚未展示”}
- 尚未解决的不确定性：{只记录会改变教学路径的事项，或“无”}

## 知识地图
| 节点 ID | 节点 | 依赖 | 状态 | 小课 HTML | 证据 |
|---|---|---|---|---|---|
| n01-foundation | {一项可独立验证的能力} | - | `planned` | - | {从这里开始} |
| n02-mechanism | {一项可独立验证的能力} | n01-foundation | `planned` | - | - |
| n03-application | {一项可独立验证的能力} | n01-foundation, n02-mechanism | `planned` | - | - |

当前位置：n01-foundation — {下一项具体行动}

## 概念证据
| 节点 ID | 维度 | 证据 | 质量 | 展示日期 | 建议复习 |
|---|---|---|---|---|---|
| n01-foundation | mechanism | {能解释的关键因果} | sound | {日期} | {日期} |
| n01-foundation | prediction | {处理过的预测、边界、比较或辨别} | sound | {日期} | {日期} |
| n01-foundation | application | {未见情境或真实作品中的应用} | sound | {日期} | {日期} |

## 待处理交互
无

## 来源台账
{遵循 source-policy.md}

## 误解追踪
| 节点 ID | 状态 | 原有模型 | 触发证据 | 纠偏方式 | 解决证据 |
|---|---|---|---|---|---|
| n01-foundation | `candidate` | {可能产生回答的模型} | {原回答或预测} | {待用反例验证} | - |

## 下一步
{一个具体行动，以及它为何由当前证据和 interaction_state 推出}
```

### Frontmatter 字段

- `current_node`：对话当前围绕的节点；在首次讲解前可以指向 `planned` 节点。
- `interaction_state`：
  - `teaching`：正在教学当前节点。
  - `awaiting-ready`：刚提供需要阅读的讲解、反馈、图、总结或产物，正在等待学习者确认已读。
  - `awaiting-answer`：已单独提出一道能力题，正在等待学习者回答。
  - `awaiting-section-choice`：当前节点已达到 `can-apply`，正在等待继续、提问或暂停。
  - `paused`：学习暂停；若 `pending_node` 非空，说明暂停发生在小节闸门。
  - `completed`：所有节点至少达到 `can-apply`。
- `pending_node`：只保存尚未进入的候选下一节点；没有时写 `null`。不得用它代替 `current_node`。
- `pending_prompt`：保存当前待处理交互的稳定 ID；没有时写 `null`。只要该 ID 非空，“待处理交互”就必须保存同一 ID、类型、完整提示和目标证据。

## 轮次等待状态机

默认使用“内容回合 → 已读等待 → 提问回合 → 答案等待 → 反馈回合”的节奏。一个助手回复只能完成一个认知动作。

### 待处理交互格式

`pending_prompt` 非空时，使用以下结构：

```markdown
## 待处理交互
- ID：ready-n01-foundation-001
- 类型：readiness
- 提示：先按自己的节奏看完这一小段；看完回复“继续”，有疑问直接问。
- 目标证据：-
```

能力题使用 `capability-question`，并保存具体证据维度：

```markdown
## 待处理交互
- ID：q-n01-foundation-002
- 类型：capability-question
- 提示：{完整的一道解释、预测、辨别或应用题}
- 目标证据：{mechanism | prediction | boundary | comparison | discrimination | application | transfer}
```

小节选择使用 `section-choice`。没有待处理交互时写“无”。ID 只使用小写 ASCII 字母、数字和连字符，并且每次新提示都生成新 ID；不能复用旧 ID。

### 状态转换

1. 准备讲解时可以短暂使用 `teaching`，但发送任何含新讲解、纠偏、例子、图、总结或产物链接的回复前，必须先创建 `readiness` 提示并写入 `awaiting-ready`。
2. `awaiting-ready` 只等待“继续”或具体疑问，不携带能力题。学习者明确准备好后，单独发送一道题，创建 `capability-question` 并写入 `awaiting-answer`。
3. `awaiting-answer` 的下一条实质回复优先按待答题解释。回答后关闭旧提示；反馈包含任何新信息时，创建新的 `readiness` 提示并回到 `awaiting-ready`，不得在同一回复追加下一题。
4. 学习者在 `awaiting-ready` 或 `awaiting-answer` 时提出疑问，先回答疑问。回答含新信息时创建新的 `readiness` 提示；准备好后再提出一题新的或等价的能力题。
5. 经过时间、运行时超时、卡片过期、会话压缩或恢复都不能关闭 `pending_prompt`，也不能生成默认答案。只有学习者的实质回复、明确取消或 Agent 在回应疑问后创建替代提示，才能关闭旧提示。
6. 如果迟到的回复带有旧提示 ID，不能直接忽略：仍能对应当前学习目标时照常处理；已经被替代时说明上下文变化，并把其中可用的思路纳入反馈。
7. 只有学习者明确要求快节奏时，才可记录偏好并合并极短反馈与下一题；首次接触、纠偏、含图或长内容仍必须分回合。

已读确认和能力题默认使用普通文本。只有工具明确保证不自动解决、不会过期，并且能力题仍可自由作答时才可使用结构化提问；凡超时语义不明，一律不用。

## 知识节点与证据

### 原子节点

- 一个节点只描述一项可以单独解释或应用的能力。
- 节点 ID 必须唯一，使用小写 ASCII 字母、数字和连字符。
- 多个依赖使用英文逗号分隔；依赖必须存在、不得指向自身，整张图不得成环。
- 一个节点只有一个状态，最多有一个持续更新的小课路径。
- `planned` 节点不得提前创建空页面；实时学习中的 `introduced` 可以暂时没有小课。
- `can-explain`、`can-apply` 和 `durable` 必须有小课。

### 状态与进度

| 状态 | 中文显示 | 阶段进度 | 晋级依据 |
|---|---|---:|---|
| `planned` | 尚未学习 | 0% | 尚未开始教学 |
| `introduced` | 已接触 | 25% | 已获得最小讲解或示例并进入问题循环 |
| `can-explain` | 能讲清 | 50% | `mechanism` 与 `prediction`、`boundary`、`comparison` 或 `discrimination` 中至少一个均为 `sound` |
| `can-apply` | 会应用 | 75% | 满足 `can-explain`，并有 `application` 或 `transfer` 的 `sound` 证据 |
| `durable` | 已巩固 | 100% | 满足 `can-apply`，并在之后取得 `durable`、`retention` 或 `review` 的 `sound` 证据 |

百分比不写入独立字段，始终从状态计算：

```text
课程阶段进度 = round(所有原子节点阶段进度之和 ÷ 节点数)
```

一个丰富回答可以满足多个维度，但必须分别登记。提示、拆题、查看答案后的复述、问题数量和自信不自动产生 `sound` 证据。

### 更新规则

- `reported`、`observed` 和 `demonstrated` 永远分开；只有 `demonstrated` 可以支持跳过节点。
- 新课程在能力样本得到回答后才写入最终知识地图，并至少记录一项由证据推出的个性化决定。
- 更强的新证据反驳旧状态时，降低状态或修订证据，不能保留冲突的高状态。
- 一次失误只形成 `candidate` 误解；反例确认或重复出现后才改为 `active`。
- 只有学习者能解释旧模型为何失效，并正确处理一个新情境，才改为 `resolved`。
- 当前节点、交互状态、待进入节点、依赖、状态和小课路径在 `course.md`、全览和小课中保持一致。

## 小节闸门状态机

节点达到 `can-apply` 后：

1. 保持 `current_node` 不变。
2. 选择依赖已满足的候选下一节点，写入 `pending_node`；最后一个节点没有候选时写 `null`。
3. 有候选下一节点时创建 `section-choice` 类型的 `pending_prompt`，写入 `interaction_state: awaiting-section-choice`；全部节点完成时清空 `pending_prompt` 并写入 `completed`。
4. 更新当前小课和全览，再总结证据并询问学习者是否还有疑问。总结本身需要阅读，因此不得在同一回复开始下一节点。
5. 用户明确继续时，才把 `current_node` 切换为 `pending_node`，清空 `pending_node` 并写回 `teaching`。
6. 用户提出疑问时留在当前节点。疑问不影响既有证据时，回答后创建 `readiness` 提示；学习者读完后重新创建小节选择。疑问暴露真实缺口时清空 `pending_node`，进入当前节点的教学节奏，并按需降低节点状态。
7. 用户暂停时写 `paused`；保留 `pending_prompt`，必要时同时保留非空 `pending_node`，以便恢复原等待点。

不要求用户点击固定按钮。“继续”“下一节”或直接提出明确的下一节点请求都可以构成继续意图；含糊表达仍需澄清。

## 恢复旧课程

恢复时先运行校验，再按状态处理：

1. 缺少 `interaction_state`、`pending_node` 或 `pending_prompt` 的旧课程，先迁移字段；不得猜测上次是否已读、已经回答或已经通过闸门。
2. 无法确认上次是否读完一段内容时，创建 `readiness` 提示并写入 `awaiting-ready`；不得自动补答或直接出题。
3. `awaiting-answer`：按“待处理交互”重述尚待回答的问题，不因时间经过将其作废。
4. `awaiting-section-choice`：重新展示本节证据和选择，不自动推进。
5. `paused`：按 `pending_prompt` 的类型恢复已读等待、待答题或小节选择；没有提示时恢复当前节点教学。
6. `introduced` 且上次因暂停结束、有实质材料时，先沉淀小课。
7. `can-explain` 及以上但缺少小课或必要证据时，补写有依据的历史小课，或降低状态后重新教学。
8. 保留既有小课编号，不创建只有标题的空页面。
