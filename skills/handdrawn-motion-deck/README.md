# handdrawn-motion-deck

生成 16:9 温暖手绘质感（Rough.js 逐笔勾勒 + 斜线阴影）与舒缓物理动效（GSAP）的交互原型 HTML 演示文稿，适用于产品发布会、技术架构对比、方案演进汇报与交互原型演示。

内置四项开箱即用能力：
1. **高可靠手绘骨架**：固定 1280×720 等比缩放舞台（禁 `100vh`）、暗色宿主深墨色按钮防护、`data-slide-id` 动效路由、左现状 vs 右改造后交互对照与 4×2 互动 Q&A 末页。
2. **所见即所得可视化编辑（按 `E` 键）**：直接点击改字、拖入/粘贴本地截图替换卡片内容、一键导出干净的单文件离线 HTML（手绘边框与动画完整保留）。
3. **自动浏览器巡检（`scripts/audit-deck.mjs`）**：Playwright 1280×720 + 注入暗色宿主 CSS 变量自动检测控制台报错、溢出、隐藏步骤、白字隐患、编辑模式可用性并输出逐页终态 PNG。
4. **纯离线打包与高清录屏**：`scripts/make-offline.mjs` 内联 `rough.js` 与 `gsap` 实现断网演示；`scripts/record-deck-video.mjs` 自动走完所有页面和交互步骤导出 1280×720 `.webm` 视频。

安装：`npx skills add caosiwei97/agent-skills --path skills/handdrawn-motion-deck --global`

环境要求：Node.js 18+；运行浏览器巡检与录屏脚本需本机可解析 `playwright`（支持 `--playwright-from /path/to/package.json`）。
