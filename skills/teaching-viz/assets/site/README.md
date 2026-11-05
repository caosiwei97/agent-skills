# teaching-viz 站点模板

与 agent-loop-demo 相同 UI 的 Astro + React + Ant Design 教学站点。内容插在 `cases/` 与 `course.json` 里，前端在构建期自动装载，不改任何样式代码。

## 内容格式

- `course.json`：`title`（顶栏与页面标题）、`status`（顶栏右侧提示）、`description`、`limitations`、`overviewTitle`（总览节点名）、`overviewFile`（总览 Markdown，相对项目根）、`runtimeDependencies`（案例运行需要的 npm 依赖，留空则跳过安装）、`lessons[]`（完整课程数据，供校验与交互演示生成）。
- 每课 `views`：动态开关 knowledge/api/db/sequence/interactive/code（默认除 code 外全部开启）；Tab 按此生成，知识点始终第一。
- 每课 `intro` + `points[]`：知识点文章按 ez-explain 工作流原创写作——开场 2-3 段场景，每个知识点一节（3-5 段：背景→机制→注意事项），措辞与来源零重合。
- 每课 `sequence`：`actors` + `arrows`（按引擎事件标题映射消息路由），同时驱动静态时序图与交互动画。
- 每课 `api`：method/path 与请求/返回说明、完整 JSON 示例（completeExamples），渲染进「接口」Tab。
- 每课 `db`：表字段（带 PK/FK/UQ 标记）、表间关系、仅含本课涉及表的 mermaid `erDiagram`，渲染进「数据库」Tab。
- `cases/<id>/index.mjs`：文件头注释 `@title` / `@group` / `@description` 驱动知识树分组与编号；代码多行格式化生成，是可执行实验，全部断言通过时退出码 0。
- `cases/<id>/knowledge.md`、`diagram.mmd`、`mindmap.md`、`interactive.html`：知识点、时序图、思维导图、独立交互演示。
- `cases/lib/*.mjs`：共享模拟引擎，出现在代码视图的 lib/ 目录并进入浏览器沙盒。
- 可选 `source/assets/overview.excalidraw`：存在时总览节点用全景画板，否则用 `overviewFile` Markdown。

每课 Tab（按 views 动态生成）：知识点 / 接口 / 数据库 / 全景图（有 Excalidraw 时）/ 流程图 / 交互演示 / 代码（显式开启时）。

## 命令

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # 静态产物在 dist/
pnpm preview    # 构建产物预览，自动带 COOP/COEP 头
pnpm validate   # 离线校验 course.json、五件套与每个案例的 CLI 运行
```

## 部署要求

- 代码视图的浏览器沙盒（WebContainer）需要 `SharedArrayBuffer`，静态服务器必须发送 COOP/COEP 头：`pnpm preview` 已内置，其他服务器用根目录 `serve.json`。
- WebContainer 首次启动、Monaco 编辑器走网络加载；离线时知识树、知识点、流程图、交互演示与思维导图仍可用，代码视图降级为只读源码。
