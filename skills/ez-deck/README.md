# ez-deck

原名 `handdrawn-motion-deck`，与 `ez-explain` 配套：生成 16:9 温暖手绘质感（Rough.js 逐笔勾勒）与物理动效（GSAP）的交互 HTML 演示文稿。

核心特性：
- **3 套结构基底 × 6 套解耦色彩主题皮肤（彻底告别审美疲劳）**：结构层提供 `editorial`（手账电影）、`mechanism`（工程机制对照）与 `keynote`（清透陶瓷亮白发布），可自由叠加 `--theme default|noir|ink|mint|swiss|slate`（暗夜精工、青绿宣纸水墨、薄荷研报、瑞士国际主义、暮光深蓝商务）与 `--chrome none` 无框广告模式，所有内置原语与 `h.palette` 自动适配亮/暗对比度。
- **跨领域开箱即用动效原语库**：内置地图沙盘（`drawRiver`/`drawMountains`/`drawFlag`/`drawLocationPin`）、技术机制（`animatePacketFlow`/`createAppendTrack`/`createBoundedQueue`）、产品 UI 仿真（`drawAppWindow`/`drawNotificationCard`/`animatePointerClick`/`drawProgressBar`）、新闻数据信息图（`drawTimeline`/`drawBarChart`/`drawLineChart`）、商业短片（`drawHeroStat`/`drawDeviceFrame`）及幂等分拍控制（SVG 原生 `data-step`、`revealOnce`、`stepSwap`）。
- **声画严格同步 1080p 有声视频导出（`.mp4` / `.webm`）**：三阶段无损 PNG 帧管道直出，支持 `--check-env` 1 秒环境预检与 `--dump-narration-only` 2 秒口播预览；逐段 TTS 自动裁切首尾静音 + `-160ms` 字幕管道前移补偿 + 书面字幕与口播解耦；内置 `--bgm auto|minimal|upbeat|ambient` 免版权合成垫乐与人声闪避（`sidechaincompress`），录屏自动隐藏交互快捷键。
- **一键零污染环境配齐 + 逐拍硬核 Browser QA 门禁**：内置 `scripts/setup-env.mjs` 将缺失的 Playwright + Chromium、`imageio-ffmpeg` 与 `edge-tts` 一键装入独立缓存目录 `~/.cache/ez-deck-runtime`（零污染业务项目）；`audit-deck.mjs` 逐拍扫描（`1..maxStep`），默认输出 `< 2 KB` 紧凑摘要与 **2×2 拼图总览板（`sheet-*.png`）**，既省步数又拦截跨拍剧透、`<path>/<line>` 穿字、圆点/旗面撞字、双行字幕压页脚、游离 `gsap` 与隐身死组。

## 三套视觉美学基底

| 风格 (`--style`) | 视觉质感 | 默认字幕 | 适用氛围 |
|---|---|---|---|
| `editorial`（手账电影风） | 24px 暖点阵手账纸 + ≥55% 留白 + 手写标题波浪线 + 莫兰迪 ≤2 强调色 | 开 (`on`) | 历史叙事、原理科普、深度教程、故事分享、带字幕视频 |
| `mechanism`（交互机制对比风） | 暖米纸双角柔光 + 钢蓝/赭石双色体系 + 可选双栏与仿真窗积木 | 关 (`off`) | 架构评审、方案/阶段横向对照、机制深挖 |
| `keynote`（现代发布与短片风） | 清透陶瓷亮白舞台 + 钴蓝/珊瑚橙 + 纯白应用窗与 Kinetic 大字（支持 `--chrome none`） | 关 (`off`) | 产品发布会、交互原型演示、60–90 秒商业广告短片 |

## 参数用法

```text
[主题或资料路径] [--style editorial|mechanism|keynote] [--theme default|noir|ink|mint|swiss|slate] [--audience tech|frontend|non-tech] [--output html|video|both] [--subtitles on|off] [--speed 0.5..2] [--pace slow|normal|fast] [--chrome full|minimal|none] [--voice yunxi|xiaoxiao|yunjian] [--bgm auto|minimal|upbeat|ambient|<file>] [--quick]
```

- 未传参数时，Skill 用**单次交互卡片**确认受众画像、视觉基底与交付形态（默认仅离线 HTML，按需录屏）；传入 `--quick` 可直接沿用默认参数生成。
- 面向非领域资深受众（`frontend` / `non-tech`）自动在正文前插入 1 页背景坐标与前置概念速览。

## 核心脚本

- `scripts/setup-env.mjs [--dry-run] [--only playwright,chromium,ffmpeg,tts]`：一键将缺失的 Playwright/Chromium、`imageio-ffmpeg` 与 `edge-tts` 安装到独立目录 `~/.cache/ez-deck-runtime`，不修改用户业务项目依赖。
- `scripts/init-deck.mjs <out.html> --style editorial|mechanism|keynote [--theme default|noir|ink|mint|swiss|slate] [--subtitles on|off] [--speed 1] [--pace normal|fast] [--chrome full|minimal|none] [--offline]`：初始化干净的 2 页视觉与运行时骨架。
- `scripts/audit-deck.mjs <deck.html> --out-dir <frames> [--all-steps] [--theme <name>] [--offline]`：1280×720 逐拍巡检并自动生成 2×2 拼图总览板 `sheet-*.png` 与紧凑摘要（完整报告落盘 `<frames>/audit-report.json`）。
- `scripts/make-offline.mjs <deck.html>`：内联本地 `rough.js`、`gsap.min.js` 与 `deck-runtime.js`（含 16 个跨领域动效原语），实现纯离线打开与编辑导出。
- `scripts/record-deck-video.mjs`：支持 `--check-env` 1 秒预检、`--dump-narration-only [out.json]` 2 秒预看口播、1920×1080 无损 PNG 帧管道直出、单段 TTS 静音裁剪、`-160ms` 字幕前移补偿、`--bgm auto` 合成垫乐与人声闪避、`SIGINT/SIGTERM` 零孤儿进程清理。

## 快捷键速览

`Space / →` 下一步 · `←` 上一步 · `P` 暂停/继续 · `[` / `]` 调速（`0` 恢复 `1x`）· `A` 自动播放 · `R` 重播本页 · `C` 开关字幕 · `1–9` 切换交互项 · `G` 目录 · `N` 讲稿 · `E` 编辑并导出离线 HTML · `F` 全屏

## 安装与联动

```bash
npx skills add caosiwei97/agent-skills --skill ez-deck -g
```

推荐与 `ez-explain` 搭配：面对杂乱的多源文档或源码时，先用 `/ez-explain <source> --mode deck-brief --audience frontend` 编译出带主题背景、前置词与单主线因果的分镜教案，再交给 `/ez-deck` 渲染成手绘动效交互 HTML。

环境要求：Node.js 18+；首次使用或缺少 Playwright/Chromium/ffmpeg/edge-tts 时，运行 `node scripts/setup-env.mjs` 即可一键自动配齐到 `~/.cache/ez-deck-runtime`（零污染业务项目，也兼容全局安装与 `--playwright-from`）。
