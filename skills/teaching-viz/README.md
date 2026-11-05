# teaching-viz

将源文档和系统方案转为分步讲解、可运行模拟与本地教学站点。默认产出与 agent-loop-demo 相同 UI 的教学站：深色主题、左侧知识树、每课 知识点/全景图/流程图/交互演示/代码 五个视图，代码可在浏览器沙盒执行。

每课包含文章、Node 执行案例、Mermaid 时序图（sequenceDiagram，分支用 alt/else）、思维导图和以时序泳道动画为主的独立交互 HTML。按学习问题组织，包含正常情况、条件变化、结果和解释。区分当前实现、待确认方案与简化模拟。

需要 Node 18+、pnpm 8+，搭建时需要 Python 3。先运行 python3 scripts/scaffold.py --output /absolute/my-course，再按 SKILL.md 编写 course.json（含每课 sequence 规格）和 cases/lib/engine.mjs，运行 node tools/render-cases.mjs、node tools/validate.mjs、pnpm install、pnpm build、pnpm preview。模板小案例仅说明格式。

安装：npx skills add caosiwei97/agent-skills --path skills/teaching-viz --global

使用：指定源文档和需要理解的问题，也可从当前对话推断。支持 --dry-run 和 --only。站点需 pnpm install；WebContainer 首次运行走网络，生产服务器必须发 COOP/COEP 头（pnpm preview 已内置）。
