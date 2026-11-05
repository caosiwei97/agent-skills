# teaching-viz

将源文档和系统方案转为分步讲解、可运行模拟与本地教学站点。默认无第三方运行依赖，也支持现有 Astro/WebContainer 项目。

每课包含文章、Node 执行案例、Mermaid 导出、思维导图和可直接打开的交互 HTML。按学习问题组织，包含正常情况、条件变化、结果和解释。区分当前实现、待确认方案与简化模拟。

需要 Node 18+，搭建时需要 Python 3。先运行 python3 scripts/scaffold.py --output /absolute/my-course，再按 SKILL.md 编写 course.json 和共享模拟逻辑，在新项目运行 npm run build、npm run validate、npm start。无需安装 npm 包。模板小案例仅说明格式。

安装：npx skills add caosiwei97/agent-skills --path skills/teaching-viz --global

使用：指定源文档和需要理解的问题，也可从当前对话推断。支持 --dry-run 和 --only。WebContainer 模式需核对依赖、浏览器支持及生产响应头。
