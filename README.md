# agent-skills

面向 Claude Code、Codex、OpenCode、Antigravity 等 AI Coding Agents 的个人通用 Skill 集合（遵循 [Agent Skills 开放规范](https://agentskills.io)，物理目录扁平，按分类管理）。

## Skills 分类总览

### 1. 知识消化与可视化教学（`learning-and-explanation`）

| Skill | Version | 定位与核心能力 | 安装命令 |
| --- | --- | --- | --- |
| [**ez-explain**](./skills/ez-explain/) | `1.2.0` | 上游知识编译器：核验时效与准确性，补齐主题背景与前置词，支持公开发文原创重写（`article`）、学习消化（`study`）及直供 Deck 的单主线分镜教案（`deck-brief`） | `npx skills add caosiwei97/agent-skills --skill ez-explain -g` |
| [**ez-deck**](./skills/ez-deck/) | `2.4.0` | 下游手绘动效演示引擎：16:9 Rough.js + GSAP 交互 HTML（3 套解耦布局 × 6 套色彩主题 `default/noir/ink/mint/swiss/slate` + 16 个内置场景动效原语 + `--chrome none` 无框广告模式）、一键零污染环境配齐（`setup-env.mjs`）、Playwright 逐拍门禁与 2×2 拼图总览板，以及单拍静音裁切 TTS + 自动闪避合成 BGM（`--bgm auto`）+ 1080p 无损直出 MP4/WebM 导出 | `npx skills add caosiwei97/agent-skills --skill ez-deck -g` |
| [**teach-me**](./skills/teach-me/) | `1.0.0` | 一对一个性化教学教练：摸底校准起点、最小讲解、一次一题与反例纠偏，沉淀可离线复习的 HTML 全览与节点小课 | `npx skills add caosiwei97/agent-skills --skill teach-me -g` |
| [**teaching-viz**](./skills/teaching-viz/) | `1.0.0` | 可运行教学站点生成器：将系统方案转化为分步课程、可执行仿真案例与本地交互站点 | `npx skills add caosiwei97/agent-skills --skill teaching-viz -g` |

### 2. 研发工作流（`dev-workflow`）

| Skill | Version | 定位与核心能力 | 安装命令 |
| --- | --- | --- | --- |
| [**commit**](./skills/commit/) | `1.0.0` | Git 提交与推送自动化：暂存区优先、风格检测、原子拆分、Hook 自动修复与冲突确认（无署名、无 co-author） | `npx skills add caosiwei97/agent-skills --skill commit -g` |
| [**gitlab**](./skills/gitlab/) | `1.0.0` | GitLab 连接与认证管理：跨平台 `glab` 安装、多实例解析、系统凭据复用与官方 `glab` Skill 同步 | `npx skills add caosiwei97/agent-skills --skill gitlab -g` |

## 推荐组合工作流

### 复杂资料 → 交互手绘讲解稿（`ez-explain` + `ez-deck`）

先用 `ez-explain` 核实资料、补齐背景、砍掉支线并生成单主线分镜教案，再交给 `ez-deck` 渲染成可离线演示的 16:9 手绘动效 HTML：

```text
# 第一步：编译单主线分镜教案（保留真实源码/字段，面向前端背景补前置词与同构代码）
/ez-explain path/to/doc.md --mode deck-brief --audience frontend --output /tmp/topic-brief.md

# 第二步：按分镜渲染手绘动效交互 HTML
/ez-deck /tmp/topic-brief.md --audience frontend --style editorial
```

## 安装与版本更新

### 方式一：本机开发实时同步（推荐作者本机使用）

通过软链接直接挂载到 `~/.agents/skills/` 与 `~/.claude/skills/`，仓库一修改，本机所有 Agent（Claude Code / Codex / OpenCode / Antigravity）实时生效，无需手动重装：

```bash
# 首次链接（如需把历史静态拷贝替换为软链接，追加 --force）
./scripts/link-local.sh
./scripts/link-local.sh --force
```

### 方式二：跨机器安装与更新（`npx skills`）

```bash
# 查看仓库可用 Skill
npx skills add caosiwei97/agent-skills --list

# 全局安装指定 Skill（或 --all 全部安装）
npx skills add caosiwei97/agent-skills --skill ez-explain -g

# 后续拉取仓库最新版本更新（自动按目录哈希比对升级）
npx skills update -g --source caosiwei97/agent-skills

# 若仓库新增了 Skill，一并拉取
npx skills update -g --source caosiwei97/agent-skills --discover
```

## 仓库目录规范

物理目录保持扁平 `skills/<skill-name>/SKILL.md`（避免嵌套目录破坏 `skills-lock.json` 更新路径），逻辑分类与版本号维护在各 Skill frontmatter 的 `metadata.category`、`metadata.version` 与本页目录表中。

## License

MIT
