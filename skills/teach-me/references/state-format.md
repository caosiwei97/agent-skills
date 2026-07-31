# 学习画像与课程状态

## 目录

- [存储边界](#存储边界)
- [学习画像](#学习画像)
- [课程状态](#课程状态)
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
  - `awaiting-section-choice`：当前节点已达到 `can-apply`，正在等待继续、提问或暂停。
  - `paused`：学习暂停；若 `pending_node` 非空，说明暂停发生在小节闸门。
  - `completed`：所有节点至少达到 `can-apply`。
- `pending_node`：只保存尚未进入的候选下一节点；没有时写 `null`。不得用它代替 `current_node`。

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
3. 有候选下一节点时写 `interaction_state: awaiting-section-choice`；全部节点完成时写 `completed`。
4. 更新当前小课和全览，再总结证据并询问学习者是否还有疑问。
5. 用户明确继续时，才把 `current_node` 切换为 `pending_node`，清空 `pending_node` 并写回 `teaching`。
6. 用户提出疑问时留在当前节点。疑问不影响既有证据时回答后重新停在闸门；疑问暴露真实缺口时清空 `pending_node`、写回 `teaching`，并按需降低节点状态。
7. 用户暂停时写 `paused`；保留非空 `pending_node`，以便恢复时重新展示闸门。

不要求用户点击固定按钮。“继续”“下一节”或直接提出明确的下一节点请求都可以构成继续意图；含糊表达仍需澄清。

## 恢复旧课程

恢复时先运行校验，再按状态处理：

1. 缺少 `interaction_state` 或 `pending_node` 的旧课程，先迁移字段；不得猜测上次是否已经通过闸门。
2. `awaiting-section-choice`：重新展示本节证据和选择，不自动推进。
3. `paused` 且有 `pending_node`：恢复小节闸门；没有 `pending_node`：恢复当前节点教学。
4. `introduced` 且上次因暂停结束、有实质材料时，先沉淀小课。
5. `can-explain` 及以上但缺少小课或必要证据时，补写有依据的历史小课，或降低状态后重新教学。
6. 保留既有小课编号，不创建只有标题的空页面。
