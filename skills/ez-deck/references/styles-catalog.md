# Visual Surface Presets Catalog

Choose **one** visual surface preset per deck via `init-deck.mjs --style <preset>`.

> **核心定位**：三套预设是**纯视觉美学基底 + 统一播放/编辑运行时引擎**，**不再绑定固定页数、固定业务槽位或强制 8 题 Q&A 结尾**。模板出厂仅含 2 页极简起手画布；每一页的构图、图示与收尾形态均由内容自由决定（参考 `references/layout-patterns.md`）。

| Preset | Template | Visual Surface & Mood | Typography & Palette | Default Subtitles | Best Suited For |
|---|---|---|---|---|---|
| **`editorial`** | `assets/templates/editorial.html` | 暖色 24px 点阵手账纸（`#f6f1e6` + 柔和暗角），≥55% 呼吸留白，无箱中箱 | 手写体标题（`Kaiti` / `WenKai`）+ 标题等宽手绘波浪线（`drawWave`）；莫兰迪色系（陶红 `#c45a3c`、琥珀 `#a4661a`、苔绿 `#3d7a5a`、黛蓝 `#3c6e9c`），单帧 ≤2 强调色 | **ON** (`subtitles: true`) | 历史叙事、原理科普、深度教程、故事分享、带同步字幕的视频演示 |
| **`mechanism`** | `assets/templates/mechanism.html` | 温暖米纸底（`#f8f4ec`）配双角柔光，利落工程排版层级 | 清晰无衬线标题 + 手绘分割线（`drawSlideRule`）与可选 `.r-card` 边框；内置对比双色体系（钢蓝 `#2563eb` vs 赭石 `#b96d2d` + 语义绿/红） | **OFF** (`subtitles: false`) | 架构评审、方案 A/B 横向对照、因果机制深挖、系统对比复盘 |
| **`keynote`** | `assets/templates/keynote.html` | 清透暖白发布纸面（`#f8f4ec`），适合大屏宣讲与产品展示 | 高对比标题层级 + 可选 KPI 跳数（`animateCounters`）、交互原型对比（`.ba-split`）与多列路线图（`.phase-cols`）积木原子 | **OFF** (`subtitles: false`) | 产品发布会、季度汇报、里程碑宣讲、业务与技术跨团队演示 |

---

## 1. `editorial` — 手账电影风视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial [--subtitles on|off] [--speed 1] [--pace normal]`
- **美学守则**：
  - **单焦点逐拍演进**：每帧聚焦一个核心视觉对象（地图轨迹、时间轴、终端、状态图），把过程拆成 2～3 拍演进，避免同屏硬塞两张密图。
  - **拒绝箱中箱**：把图形直接画在点阵纸面上，不套多余的外框容器。
  - **短标题 + 同步字幕**：`.ed-title` 保持精炼（4～12 字）配等宽 `drawWave` 下划线；解说交给底部 `cueSub(tl, at, text)` 同步字幕胶囊。

## 2. `mechanism` — 交互机制对比风视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style mechanism [--subtitles on|off] [--speed 1] [--pace normal]`
- **美学守则**：
  - **对照与全幅自由混搭**：横向对比页可用内置 `.ba-grid` + `drawMidArrow`，但全局概览、单链路演进、总结决策矩阵完全可以自由采用全幅画布，不必每页都硬拆左右两栏。
  - **列高视觉平衡**：使用双栏对照时，通过 `justify-content: space-between` 与底部结论条保持左右视觉重心均衡。

## 3. `keynote` — 产品宣讲发布风视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style keynote [--subtitles on|off] [--speed 1] [--pace normal]`
- **美学守则**：
  - **数据与原型直观化**：按需使用内置 `animateCounters`、`ensureHandFrame`、`.ba-split` 聊天/原型积木与 `.phase-cols` 三列路线图；虚构/规划数据必标 `示意`。
  - **收尾随场景而定**：可用全景结论、三阶段行动清单、核心启示或按需精简 Q&A（3～6 题即可），绝不强制 4×2 凑题。

---

## 4. 按题材微调色盘与统一运行时能力（三套基底全覆盖）

- **题材色调微调**：三套基底均允许在 `.deck-root` 内局部调整 1～2 个强调色变量以贴合题材氛围（例如历史战史用朱砂+黛青，环保科普用苔绿+暖褐），前提是保留高明度暖纸底、深色高对比墨字与单帧 ≤2 种强调色。
- **全套共享的运行时控制**：
  - **配置持久化**：`/*DECK_CONFIG_START*/ window.__DECK_CONFIG__ = { style, subtitles, speed, pace }; /*DECK_CONFIG_END*/`
  - **倍速调节**：工具栏 `速度 1x` 按钮（`0.5x / 0.75x / 1x / 1.25x / 1.5x / 2x`）、快捷键 `[` 减速 / `]` 加速 / `0` 恢复 `1x`、URL 参数 `?speed=0.75`。
  - **暂停 / 继续**：工具栏 `⏸ 暂停 (P)` 与快捷键 `P`（同步暂停 GSAP timeline、spinner 与自动播放）。
  - **HTML 自动播放**：工具栏 `▶ 自动 (A)` 与快捷键 `A`（等动画播完 + 按可见字数自动计算阅读时间 + 完整遍历交互项；支持 `?autoplay=1&pace=slow|normal|fast`）。
  - **同步字幕**：快捷键 `C`、工具栏按钮与 `?subtitles=on|off`。
  - **所见即所得编辑导出**：快捷键 `E`，导出离线单文件 HTML 时自动持久化最新 `speed` / `pace` / `subtitles`。
