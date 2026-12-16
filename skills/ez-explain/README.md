# ez-explain

将一篇或多篇信息源验证、消化并重组为层层递进的文章、深度学习笔记，或供 `ez-deck` 消费的单主线分镜教案。

## 功能

- 支持多篇信息源输入（文件 / URL / 粘贴文本）与受众深度校准（`--audience tech|frontend|non-tech`）
- 先验证信息源质量：检查时效性与准确性，过时内容联网搜索更新
- 开篇补齐「主题背景与体系坐标」+「A/B/C 三类词分流与冷启动非源码读者盲测」，支持用 2～3 行前端同构代码桥接陌生机制，禁用非技术戏剧化自造隐喻词
- 三种输出模式：
  - `--mode article`（默认）：公开发布技术文章，严格原创表达并更换示例场景防抄袭，配 Mermaid 图与 AI 腔检查
  - `--mode study`：个人深度学习消化，保留真实项目场景、字段名与必要源码锚点（内部词首次必拆解），强制单主线递进
  - `--mode deck-brief`：直接输出单主线 + 单样本（Anchor Scenario）分镜教案，自动裁剪非主线 C 类内部源码代号，下游喂给 `/ez-deck` 渲染 16:9 手绘动效交互 HTML

## 安装与更新

```bash
# 全局安装（所有项目可用）
npx skills add caosiwei97/agent-skills --skill ez-explain -g

# 仅当前项目安装
npx skills add caosiwei97/agent-skills --skill ez-explain

# 拉取最新版本更新
npx skills update -g --source caosiwei97/agent-skills
```

## 使用

```text
# 1. 公开发文原创重写（默认）
/ez-explain path/to/source.md

# 2. 个人学习消化（保留真实项目代码，面向前端背景）
/ez-explain path/to/doc.md --mode study --audience frontend

# 3. 与 ez-deck 联动：先编译单主线分镜教案，再渲染交互 HTML
/ez-explain path/to/doc.md --mode deck-brief --audience frontend --output /tmp/topic-brief.md
/ez-deck /tmp/topic-brief.md --audience frontend --style editorial
```

### 参数

- `$ARGUMENTS` — 信息源路径或 URL（可多个，空格分隔）
- `--mode <article|study|deck-brief>` — 输出模式（默认 `article`）
- `--audience <tech|frontend|non-tech>` — 受众背景校准
- `--output <path>` — 输出文件路径（默认打印到终端）
- `--outline-only` — 仅生成大纲，不写正文
- `--no-verify` — 跳过信息源验证

## License

MIT
