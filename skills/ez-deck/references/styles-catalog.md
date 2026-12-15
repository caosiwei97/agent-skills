# Visual Surface Presets Catalog

Choose **one** visual surface preset per deck via `init-deck.mjs --style <preset>`.

> **核心定位**：三套预设是**纯视觉美学基底 + 统一播放/编辑运行时引擎**，**不再绑定固定页数、固定业务槽位或强制 8 题 Q&A 结尾**。模板出厂仅含 2 页极简起手画布；每一页的构图、图示与收尾形态均由内容自由决定（参考 `references/layout-patterns.md`）。

| Preset | Template | Visual Surface & Mood | Typography & Palette | Default Subtitles | Best Suited For |
|---|---|---|---|---|---|
| **`editorial`** *(Default)* | `assets/templates/editorial.html` | 暖色 24px 点阵手账纸（`#f6f1e6` + 柔和暗角），≥55% 呼吸留白，支持手绘卡片 `.r-card` 与自由图形 | 手写体标题（`Kaiti` / `WenKai`）+ 标题等宽手绘波浪线（`drawWave`）；莫兰迪色系（陶红 `#c45a3c`、琥珀 `#a4661a`、苔绿 `#3d7a5a`、黛蓝 `#3c6e9c`），单帧 ≤2 强调色 | **OFF** (`subtitles: false`) | **默认手绘风**，通吃技术原理科普、深度教程、历史叙事、方案讲解与故事分享 |
| **`mechanism`** | `assets/templates/mechanism.html` | 温暖米纸底（`#f8f4ec`）配双角柔光，利落工程排版层级 | 清晰无衬线标题 + 手绘分割线（`drawSlideRule`）与可选 `.r-card` 边框；内置对比双色体系（钢蓝 `#2563eb` vs 赭石 `#b96d2d` + 语义绿/红） | **OFF** (`subtitles: false`) | 架构评审、方案 A/B 横向对照、因果机制深挖、系统对比复盘 |
| **`keynote`** | `assets/templates/keynote.html` | **清透陶瓷亮白舞台**（`#ffffff → #f8fafc` + 极柔和电蓝/珊瑚橙空气感光晕），与 `mechanism` 米纸彻底拉开代差 | 深石墨墨色（`#0f172a`）+ 钴蓝主强调（`#2563eb`）+ 珊瑚橙点缀（`#ea580c`）；内置现代发布会大字阶（`.kn-hero-title`）、纯白浮层窗（`.kn-window`）与 `drawAppWindow`/`drawNotificationCard`/`drawHeroStat`/`drawDeviceFrame`；商业短片可配 `--chrome none` 去页眉页脚 | **OFF** (`subtitles: false`) | 产品发布会、交互原型演示、60–90 秒商业产品广告（配 `--pace fast --chrome none --bgm auto`）、季度宣讲 |

---

## 1. `editorial` — 手账电影风视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style editorial [--theme default|noir|ink|mint|swiss|slate] [--subtitles on|off] [--speed 1] [--pace normal]`
- **美学守则**：
  - **单焦点逐拍演进**：每帧聚焦一个核心视觉对象（地图轨迹、时间轴、终端、状态图），把过程拆成 2～3 拍演进，避免同屏硬塞两张密图。
  - **拒绝箱中箱**：把图形直接画在点阵纸面上，不套多余的外框容器。
  - **短标题 + 同步字幕**：`.ed-title` 保持精炼（4～12 字）配等宽 `drawWave` 下划线；解说交给底部 `cueSub(tl, at, text)` 同步字幕胶囊。
- **暖纸手绘默认色盘对比度速查表**（WCAG 2.1 实测值，全部通过 `audit-deck.mjs` 的 `>= 3.0` 硬门槛；直接选用下列 Token，无需再去翻查 `deck-runtime.js` 或 `audit-deck.mjs`）：

  | 角色 | CSS 变量 / Hex | 相对暖纸 `#f6f1e6` | 相对配套浅底 | 用途与避坑 |
  |---|---|---|---|---|
  | 主文字 | `--ink` `#352a22` | `12.38:1` | `13.36:1`（`#fcfaf4`） | 标题、正文、核心图示标签 |
  | 次级文字 | `--ink-2` `#5d5044` | `6.91:1` | `7.46:1`（`#fcfaf4`） | 副标题、说明文案、坐标轴标签 |
  | 弱化注脚 | `--ink-3` `#736558` | `5.00:1` | `5.39:1`（`#fcfaf4`） | 页脚、眉标、辅助注释（**勿再用更浅灰如 `#9ca3af`/`#a8a29e`**） |
  | 陶红强调 | `--terra` `#c45a3c` | `3.82:1` | `3.50:1`（`--terra-bg` `#f6e4dc`） | 主焦点、警示、代价提示；白字盖底 `4.31:1` |
  | 琥珀强调 | `--amber` `#a4661a` | `4.15:1` | `3.92:1`（`--amber-bg` `#f5ead6`） | 中间态、高亮标注；白字盖底 `4.67:1`（**勿用亮橙 `#f59e0b` 当浅底字色**） |
  | 苔绿强调 | `--sage` `#3d7a5a` | `4.51:1` | `4.28:1`（`--sage-bg` `#e1efe6`） | 正向路径、通过态；白字盖底 `5.08:1` |
  | 黛蓝强调 | `--slate` `#3c6e9c` | `4.78:1` | `4.53:1`（`--slate-bg` `#e2edf6`） | 另一支对照路径、流程节点；白字盖底 `5.38:1` |
  | 深蓝强调 | `--blue-deep` `#2a5378` | `7.15:1` | `6.78:1`（`--blue-bg` `#e2edf6`） | 小号蓝字/代码标识高对比首选 |

## 2. `mechanism` — 交互机制对比风视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style mechanism [--theme default|noir|ink|mint|swiss|slate] [--subtitles on|off] [--speed 1] [--pace normal]`
- **美学守则**：
  - **对照与全幅自由混搭**：横向对比页可用内置 `.ba-grid` + `drawMidArrow`，但全局概览、单链路演进、总结决策矩阵完全可以自由采用全幅画布，不必每页都硬拆左右两栏。
  - **列高视觉平衡**：使用双栏对照时，通过 `justify-content: space-between` 与底部结论条保持左右视觉重心均衡。

## 3. `keynote` — 清透现代发布会与产品短片视觉基底

- **初始化**：`node <skill>/scripts/init-deck.mjs /path/to/deck.html --style keynote [--theme default|noir|ink|mint|swiss|slate] [--subtitles on|off] [--speed 1] [--pace normal|fast] [--chrome full|minimal|none]`
- **美学守则**：
  - **锐利现代产品质感**：采用纯白立体应用窗（`drawAppWindow` / `.kn-window`）、防撞通知卡片（`drawNotificationCard`）、单源进度条（`drawProgressBar`）与 64–108px 大字冲击（`drawHeroStat`），避免大窗口内部大片死白空洞（>45%）。
  - **商业短片无框模式**：制作 60–90 秒快节奏产品广告时，配合 `--pace fast --chrome none --subtitles off --bgm auto` 去掉顶部进度条与页脚页码，以画内 Kinetic 大字与硬件/界面特写动画主导视觉节奏。
  - **收尾随场景而定**：产品发布可用“值得用/不值得/下一步试用”或核心收益对比，广告短片用“产品 Hero + 4 卖点胶囊 + CTA”收口，绝不强制 4×2 凑 Q&A 题。

---

## 4. 解耦色彩主题皮肤（`--theme`，5 套全新高质感配色打破审美疲劳）

任意布局基底（`editorial` / `mechanism` / `keynote`）均可自由叠加以下 5 套色彩皮肤（通过 `init-deck.mjs --theme <name>`、URL 参数 `?theme=<name>` 或 `window.__API__.setTheme('<name>')` 实时切换），无需复制模板；所有内置 SVG 动效原语及 `h.palette`（`ink` / `ink2` / `ink3` / `paper` / `card` / `accent` / `accent2` / `blue` / `green` / `red` / `amber`）会自动同步适配亮/暗对比度：

| 主题 (`--theme`) | 视觉气质与核心色板 | 适用题材 |
|---|---|---|
| **`noir`**（暗夜精工） | 深炭黑 `#0d1118` + 极克制顶部冰蓝柔光 + 深石板浮卡 `#161e2b` + 柔白 `#f1f5f9` + 冰瓷蓝 `#38bdf8` / 琥珀金 `#f59e0b`（严禁廉价荧光赛博霓虹） | 高端硬件发布、安全/底层架构深潜、商业广告大片 |
| **`ink`**（宣纸水墨） | 淡冷宣纸 `#f5f4ee` + 松烟浓墨 `#1c2624` + 千里江山石青 `#235d6e` + 印泥朱砂 `#b83b2a` + 石绿 `#2d6a4f` | 历史地理、国学人文、宏观叙事（彻底告别暖米纸疲劳） |
| **`mint`**（薄荷研报） | 极淡薄荷灰白 `#f3f8f6` + 深森墨 `#0f2925` + 森林松绿 `#0f766e` + 暖琥珀 `#d97706` | 行业研报、医疗/生命科学科普、数据报告、教学课程 |
| **`swiss`**（瑞士平面） | 画廊纯白 `#ffffff` + 32px 精密极淡网格 + 纯黑粗排 `#111111` + 经典瑞士红 `#dc2626` | 新闻热点评论、产品宣言、强观点输出、杂志专题 |
| **`slate`**（暮光深蓝） | 冷银灰纸 `#f4f6fa` + 深海军墨 `#0f1b33` + 皇家深蓝 `#1e3a8a` + 温润铜金 `#b45309` | 企业季度复盘、B2B 战略方案、架构评审、金融财报 |

> **暗夜精工 `noir` 编写提示**：若在 `noir` 主题下编写自定义 SVG，请使用 `h.palette.ink` / `h.palette.ink2` / `h.palette.card` / `h.palette.accent`，切勿硬编码深棕 `#272019` 墨字，否则会在暗底上触发 `audit-deck.mjs` 的 `lowContrastIssues` 拦停。

---

## 5. 按题材微调色盘与统一运行时能力（全组合覆盖）

- **题材色调微调**：任一基底与主题组合均允许在 `.deck-root` 内局部微调 1～2 个强调色变量以贴合题材氛围，前提是满足可读对比度（`>= 3:1`）与单帧 ≤2 种主强调色。
- **全套共享的运行时控制**：
  - **配置持久化**：`/*DECK_CONFIG_START*/ window.__DECK_CONFIG__ = { style, theme, subtitles, speed, pace, chrome }; /*DECK_CONFIG_END*/`
  - **真全屏铺满 + 伪全屏降级**：按 `F` 或点 `⛶ 全屏` 按当前视口动态等比铺满 16:9（无 1520px 上限黑边），底部控制栏变为自动淡出隐藏的深色毛玻璃悬浮胶囊（跨主题高对比度）；iOS Safari / iframe 环境下自动降级 CSS 伪全屏。
  - **移动端自适应与触控手势**：支持舞台左右滑（`touchstart`/`touchend`）与轻点左/右侧翻页；窄屏自动折叠辅助按钮至 `⋯ 更多` 3×3 面板，目录升级全屏抽屉，竖屏开启字幕自动切换至舞台下方大字伴读条（零遮挡）。
  - **画框模式（`--chrome`）**：`full`（默认完整页眉/页脚/进度条）、`minimal`（隐藏页脚左文案）、`none`（隐藏顶部进度条与底部页脚，适合商业短片与全屏电影感舞台；支持 URL `?chrome=none`）。
  - **录屏自动净化**：视频录屏时自动为 `#deckRoot` 挂载 `.is-recording` 类，自动隐去 `.hint-interactive` 与模板交互快捷键说明，避免烤进 MP4 视频帧。
  - **倍速调节**：工具栏 `速度 1x` 按钮（`0.5x / 0.75x / 1x / 1.25x / 1.5x / 2x`）、快捷键 `[` 减速 / `]` 加速 / `0` 恢复 `1x`、URL 参数 `?speed=0.75`。
  - **暂停 / 继续**：工具栏 `⏸ 暂停 (P)` 与快捷键 `P`（同步暂停 GSAP timeline、spinner 与自动播放）。
  - **HTML 自动播放**：工具栏 `▶ 自动 (A)` 与快捷键 `A`（等动画播完 + 按可见字数自动计算阅读时间 + 完整遍历交互项；支持 `?autoplay=1&pace=slow|normal|fast`）。
  - **精致防遮挡字幕（默认关闭）**：快捷键 `C`、工具栏按钮与 `?subtitles=on|off`；内置于 1280×720 坐标舞台随画布等比缩放，开启时自动为 `.s-body` 预留 `48px` 底部安全区。
  - **所见即所得编辑导出**：快捷键 `E`，导出离线单文件 HTML 时自动持久化最新 `style` / `theme` / `speed` / `pace` / `subtitles` / `chrome`。
