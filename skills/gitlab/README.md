# gitlab

GitLab 配置与连接管理 Skill：跨平台安装 `glab`、识别当前仓库对应实例、复用系统登录态，并同步官方 `glab` skill。

## 核心行为

- 优先复用 `glab` 已保存的系统凭据，不要求每次操作都提供 `GITLAB_TOKEN`。
- 多实例场景优先使用当前仓库 remote，避免旧配置把请求错误发送到 `gitlab.com`。
- 支持 `gitlab.com`、企业内网和自托管 GitLab。
- 不读取项目 `.env`，不从 `glab` 配置或系统凭据库提取 Token。
- 首次未登录时才引导 `glab auth login` 或使用进程级 `GITLAB_TOKEN`。
- 自动安装并同步 GitLab 官方 `glab` skill，业务操作命令由官方 skill 提供。

## 安装

```bash
npx skills add caosiwei97/agent-skills --path skills/gitlab --global
```

## 日常检查

在目标仓库中运行：

```bash
bash ~/.agents/skills/gitlab/scripts/check.sh
```

也可以显式指定实例：

```bash
bash ~/.agents/skills/gitlab/scripts/check.sh --hostname gitlab.example.com
```

实例解析顺序为：显式参数 → `GITLAB_HOST` → 当前仓库 remote → skill 配置 → `glab` 全局配置。

## 首次配置

已经通过 `glab` 登录时无需 Token：

```bash
bash ~/.agents/skills/gitlab/scripts/setup.sh --url https://gitlab.example.com
```

尚未登录时：

```bash
glab auth login --hostname gitlab.example.com
bash ~/.agents/skills/gitlab/scripts/setup.sh --url https://gitlab.example.com
```

非交互环境也可通过进程环境或 stdin 提供 Token。Token 仅交给 `glab` 完成认证，本 skill 不持久化 Token。

## 安全边界

- 不输出 Token 明文。
- 不读取仓库或项目 `.env`。
- 不把 Token 写入配置、日志或 Git 提交。
- 日常操作只使用 `glab` 支持的系统环境与凭据库。

## License

MIT
