# agent-skills

A collection of agent skills for OpenCode, Claude Code, and other AI coding agents.

## Skills

| Skill                          | Description                                        | Install                                                       |
| ------------------------------ | -------------------------------------------------- | ------------------------------------------------------------- |
| [**commit**](./skills/commit/) | Git 提交与推送自动化：风格检测、原子拆分、冲突处理 | `npx skills add caosiwei97/agent-skills --path skills/commit --global` |
| [**teaching-viz**](./skills/teaching-viz/) | Markdown 教学内容可视化：扫描目录、生成思维导图/Mermaid 流程图、启动交互式教学页面 | `npx skills add caosiwei97/agent-skills --path skills/teaching-viz --global` |
| [**ez-explain**](./skills/ez-explain/) | 多源消化重写：验证时效性、融合知识点、原创表达、配 Mermaid 图 | `npx skills add caosiwei97/agent-skills --path skills/ez-explain --global` |
| [**teach-me**](./skills/teach-me/SKILL.md) | 先摸底定制路线；以问题、证据和小节确认推进，并沉淀 HTML 小课 | `npx skills add caosiwei97/agent-skills --path skills/teach-me --global` |
| [**gitlab**](./skills/gitlab/) | GitLab 全栈 Skill：跨平台 glab 安装 + 任意实例配置 + Token 检测 + 官方 glab 命令参考自动同步 | `npx skills add caosiwei97/agent-skills --path skills/gitlab --global` |
| [**handdrawn-motion-deck**](./skills/handdrawn-motion-deck/) | 16:9 手绘动效交互 HTML PPT：3 套风格预设（手账电影 / 机制对比 / 发布宣讲）、受众自适应、术语保真门禁、`E` 键编辑导出与暗色宿主巡检 | `npx skills add caosiwei97/agent-skills --path skills/handdrawn-motion-deck --global` |

## Install

```bash
# Install a specific skill (global, available in all projects)
npx skills add caosiwei97/agent-skills --path skills/<skill-name> --global

# Install to current project only
npx skills add caosiwei97/agent-skills --path skills/<skill-name>

# List all available skills
npx skills add caosiwei97/agent-skills --list
```

## License

MIT
