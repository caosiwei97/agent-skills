# teach-me

一个“全貌优先、先讲后练”的持续一对一个性化教学 Skill。

它会结合用户提供的学习资料和最新高可信行业知识，先建立知识地图并完成教师式讲解，再通过少量理解检查、实际应用、间隔复习和学习画像帮助用户真正掌握主题。

每门课程都会生成一套可离线复习的 HTML：

- `overview.html`：可点击的知识全览图，显示依赖关系、当前位置和学习状态。
- `lessons/*.html`：每个已讲知识节点对应一页短小、完整的小课。
- 首次建课会自动尝试打开全览图和当前小课；之后进入新节点时自动打开该节点的小课。

## 设计来源

`teach-me` 的学习状态、个性化辅导、掌握学习、间隔复习、交错练习和错误认知跟踪等设计，借鉴自 [Sigma](https://github.com/sanyuan0704/sanyuan-skills/tree/main/skills/sigma)。

在 Sigma 的基础上，本 Skill 针对零基础学习体验进行了重新设计：

- 默认先展示完整知识框架，再进入局部概念。
- 首次接触时先讲解、再给完整示例，之后才提问。
- 每个概念默认只安排一道理解检查，避免连续追问和填空式引导。
- 引导一次仍未理解时直接补讲，不要求用户持续猜答案。
- 正确选择必须有合理解释，避免把蒙对当成掌握。
- 将用户资料与最新官方、权威来源交叉验证，主动标记过时和冲突内容。
- 用 `introduced`、`can-explain`、`can-apply`、`durable` 等证据状态代替虚构的掌握百分比。
- 学习画像自动保存，同时持续在对话中提示“全貌、当前位置和下一步”。
- 保留 Sigma 首次生成学习地图后自动打开 HTML 的体验，并把 HTML 扩展为可回溯的小课体系。
- 借鉴 `teach` 的小课模式：一个知识节点对应一个短小、独立、可链接和可打印的 HTML 页面。

## 安装

```bash
# 全局安装
npx skills add caosiwei97/agent-skills --path skills/teach-me --global

# 仅当前项目
npx skills add caosiwei97/agent-skills --path skills/teach-me
```

## 使用

```text
/teach-me Kubernetes Deployment
/teach-me 结合这些资料系统教我 React Server Components
我是零基础，想系统学习线性代数，目标是看懂机器学习中的矩阵运算
```

也可以直接提供本地文件、URL、课程笔记或书籍章节。Skill 会把这些资料作为学习范围和语境，并在必要时查询最新权威来源进行校验和补充。

## 教学流程

```text
读取画像与资料
→ 获取并核验最新知识
→ 展示整体学习地图
→ 生成并打开 HTML 全览图
→ 讲解当前概念
→ 演示完整例子
→ 生成并打开当前节点小课
→ 一道理解检查
→ 实际应用
→ 回到全貌总结
→ 保存进度并安排复习
```

## License

MIT。`teach-me` 保持与 Sigma 相同的开源许可证，并保留原项目的版权声明。详见 [LICENSE](./LICENSE)。
