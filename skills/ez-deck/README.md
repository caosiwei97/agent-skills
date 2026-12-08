# ez-deck

原名 `handdrawn-motion-deck`，与 `ez-explain` 配套：生成 16:9 温暖手绘质感（Rough.js 逐笔勾勒）与舒缓物理动效（GSAP）的交互 HTML 演示文稿，支持受众深度自适应、3 套独立风格骨架、生成前术语保真门禁、内置 `E` 键所见即所得编辑、Playwright 暗色宿主自动巡检与按需高清录屏。

## 三套独立风格预设

| 风格 (`--style`) | 适用场景 | 视觉特征 | 默认字幕 |
|---|---|---|---|
| `editorial`（手账电影风） | 原理科普、技术教程、带字幕视频演示 | 24px 点阵手账纸 + 柔和暗角 + 莫兰迪 ≤2 色 + ≥55% 留白 + 单焦点终端/时间条演进 | 开 (`on`) |
| `mechanism`（交互机制对比风） | 架构评审、系统 A/B 横向机制对比 | 暖纸底 + 左右双栏同屏对照 (`.ba-grid`) + 仿真窗口与多步物理交互动画 | 关 (`off`) |
| `keynote`（产品发布宣讲风） | 产品发布会、季度规划、对外宣讲 | 2×2 议程封面 + 自动连播 KPI/趋势折线 + 交互原型前后对比 + 三阶段路线 + Q&A | 关 (`off`) |

## 参数用法

```text
[主题或资料路径] [--style editorial|mechanism|keynote] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--quick]
```

- 未传参数时，Skill 会用**单次交互卡片**同时确认受众画像、风格预设与交付形态（默认仅离线 HTML，按需录屏）；传入 `--quick` 可跳过确认直接自动生成。
- 面向非资深技术受众（`frontend` / `non-tech`）自动在正文前插入 1 页前置概念速览；面向 `tech` 受众跳过基础铺垫直奔深水区。
- 内置 **Step 2.5 生成前文案与术语保真门禁**：严禁「临时工 / 工单机 / 拔线 / 拉电闸 / 偷师」等过度生活类比与汇报黑话，保留准确工程名词。

## 核心脚本

- `scripts/init-deck.mjs <out.html> --style editorial|mechanism|keynote [--subtitles on|off] [--offline]`：按风格初始化轻量骨架。
- `scripts/audit-deck.mjs <deck.html> --out-dir <frames> [--offline]`：1280×720 暗色宿主自动巡检（报错、溢出、隐藏步、白字按钮、`100vh`、`E` 键编辑闭环）并输出终态 PNG。
- `scripts/make-offline.mjs <deck.html>`：内联本地 `rough.js` 与 `gsap.min.js`，实现纯离线打开与编辑导出。
- `scripts/record-deck-video.mjs <deck.html> <out.webm> [--subtitles on|off]`：按需导出 1280×720 高清录屏。

## 安装与联动

```bash
npx skills add caosiwei97/agent-skills --skill ez-deck -g
```

推荐与 `ez-explain` 搭配：面对杂乱的多源文档或源码时，先用 `/ez-explain <source> --mode deck-brief --audience frontend` 编译出带主题背景、前置词与单主线因果的分镜教案，再交给 `/ez-deck` 渲染成手绘动效交互 HTML。

环境要求：Node.js 18+；运行浏览器巡检与录屏脚本需本机可解析 `playwright`（支持 `--playwright-from /path/to/package.json` 或 `PLAYWRIGHT_PACKAGE_JSON`）。
