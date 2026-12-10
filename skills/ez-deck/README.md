# ez-deck

原名 `handdrawn-motion-deck`，与 `ez-explain` 配套：生成 16:9 温暖手绘质感（Rough.js 逐笔勾勒）与物理动效（GSAP）的交互 HTML 演示文稿。

核心特性：
- **视觉基底与内容完全解耦**：3 套视觉基底（`editorial` / `mechanism` / `keynote`）只提供纸张质感、配色与播放编辑引擎，**不再强塞固定业务示例页或 8 题 Q&A 结尾**；按题材（技术架构、历史战史、科普教程、产品发布等）自由设计页型与 6 种收尾形态。
- **全链路播放控速与自动放映**：支持 `0.5x–2x` 动画调速（`[` / `]` / `0` 或点击倍速按钮）、暂停/继续（`P`）、以及按可见字数自适应留出阅读时间的 HTML 自动连播（`A`）。
- **声画严格同步有声视频导出（`.mp4` / `.webm`）**：采用三阶段音频驱动流水线，默认使用跨平台微软 `edge-tts`（免 Key、支持 `yunxi`/`xiaoxiao`/`yunjian` 等自然神经语音，预留 OpenAI 兼容 API 与 macOS `say` 兜底）按拍与按交互题分段合成配音，**利用逐句毫秒时间戳驱动画面字幕实时逐句同步**（支持 `--subtitle-mode synced|static|off` 与 `--export-srt`），末端 `loudnorm` 标准化人声响度并支持 `--bgm` 自动压低音量与片头尾淡入淡出。
- **工程级可靠交付**：受众深度自适应、生成前术语保真与去 AI 腔门禁、内置 `E` 键所见即所得改字贴图与离线导出、Playwright 暗色宿主自动巡检（含 `svgOk` 叠字/裁切/字幕遮挡几何检测、`controlsOk` 与 `editorOk`）。

## 三套视觉美学基底

| 风格 (`--style`) | 视觉质感 | 默认字幕 | 适用氛围 |
|---|---|---|---|
| `editorial`（手账电影风） | 24px 暖点阵手账纸 + ≥55% 留白 + 手写标题波浪线 + 莫兰迪 ≤2 强调色 | 开 (`on`) | 历史叙事、原理科普、深度教程、故事分享、带字幕视频 |
| `mechanism`（交互机制对比风） | 暖米纸双角柔光 + 钢蓝/赭石双色体系 + 可选双栏与仿真窗积木 | 关 (`off`) | 架构评审、方案/阶段横向对照、机制深挖 |
| `keynote`（宣讲发布风） | 清透暖白发布纸面 + 可选 KPI/折线/原型/路线图积木 | 关 (`off`) | 产品发布、季度规划、对外宣讲 |

## 参数用法

```text
[主题或资料路径] [--style editorial|mechanism|keynote] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--speed 0.5..2] [--pace slow|normal|fast] [--voice yunxi|xiaoxiao|yunjian] [--quick]
```

- 未传参数时，Skill 用**单次交互卡片**确认受众画像、视觉基底与交付形态（默认仅离线 HTML，按需录屏）；传入 `--quick` 可直接沿用默认参数生成。
- 面向非领域资深受众（`frontend` / `non-tech`）自动在正文前插入 1 页背景坐标与前置概念速览。

## 核心脚本

- `scripts/init-deck.mjs <out.html> --style editorial|mechanism|keynote [--subtitles on|off] [--speed 1] [--pace normal] [--offline]`：初始化干净的 2 页视觉与运行时骨架。
- `scripts/audit-deck.mjs <deck.html> --out-dir <frames> [--offline]`：1280×720 暗色宿主自动巡检（报错、溢出、隐藏步、白字按钮、`100vh`、`svgOk` 叠字/跨层遮挡/路线穿字/裁切、弱对比度、封面 `<h1>`、`controlsOk`、`editorOk`）并输出终态 PNG。
- `scripts/make-offline.mjs <deck.html>`：内联本地 `rough.js`、`gsap.min.js` 与 `deck-runtime.js`（内置双层水彩河道、立体山脉、实体旗帜与城镇坐标原语），实现纯离线打开与编辑导出。
- `scripts/record-deck-video.mjs <deck.html> <out.mp4|out.webm> [--resolution 1080p|720p] [--tts auto|edge|openai|macos|none] [--voice yunxi|xiaoxiao|yunjian] [--subtitle-mode synced|static|off] [--export-srt <out.srt>] [--bgm <music.mp3>] [--speed 1] [--pace slow|normal|fast] [--qa-mode all|skip|<N>]`：默认以 1920×1080 无损 PNG 帧管道直出（Pass 3 视频流无损直通），导出首帧零白屏、逐句字幕同步、48kHz 响度标准化的高清有声 `.mp4`/`.webm`（兼容旧版 Deck）。

## 快捷键速览

`Space / →` 下一步 · `←` 上一步 · `P` 暂停/继续 · `[` / `]` 调速（`0` 恢复 `1x`）· `A` 自动播放 · `R` 重播本页 · `C` 开关字幕 · `1–9` 切换交互项 · `G` 目录 · `N` 讲稿 · `E` 编辑并导出离线 HTML · `F` 全屏

## 安装与联动

```bash
npx skills add caosiwei97/agent-skills --skill ez-deck -g
```

推荐与 `ez-explain` 搭配：面对杂乱的多源文档或源码时，先用 `/ez-explain <source> --mode deck-brief --audience frontend` 编译出带主题背景、前置词与单主线因果的分镜教案，再交给 `/ez-deck` 渲染成手绘动效交互 HTML。

环境要求：Node.js 18+；运行浏览器巡检与录屏自动探测本地或全局 `playwright` / `playwright-core`（也支持 `--playwright-from` 或 `PLAYWRIGHT_PACKAGE_JSON`）；导出有声 `.mp4`/`.webm` 需安装 `ffmpeg`（缺独立 `ffprobe` 时自动回退 `ffmpeg` 测时长）与 `uv`（或 `edge-tts`）。
