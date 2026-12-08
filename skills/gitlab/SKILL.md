---
name: gitlab
description: "Use when configuring, authenticating, or troubleshooting GitLab/glab across gitlab.com or self-hosted instances, especially with multiple hosts, stale host configuration, missing process tokens, expired credentials, or an already logged-in glab session."
metadata:
  category: dev-workflow
  version: "1.0.0"
---

# GitLab

Use this skill for the connection layer: install `glab`, resolve the intended GitLab instance, verify authentication, and keep the official `glab` skill current. Delegate MR, issue, CI, pipeline, epic, and search operations to the official `glab` skill.

## Security invariants

- Never print, persist, echo, or extract a GitLab token.
- Never source a project or repository `.env` file for GitLab credentials.
- Never read a token out of the `glab` configuration or OS credential store.
- Let `glab` resolve credentials from its supported system environment and credential store.
- Pass a token through stdin only during first-time authentication when no stored credential exists.

## Daily workflow

Resolve `GITLAB_SKILL_DIR` to the directory containing this `SKILL.md`. Keep the command working directory set to the repository involved in the GitLab operation, then invoke the skill script by absolute path:

```bash
bash "$GITLAB_SKILL_DIR/scripts/check.sh"
```

Override host resolution only when the target is not represented by the current repository:

```bash
bash "$GITLAB_SKILL_DIR/scripts/check.sh" --hostname gitlab.example.com
```

`check.sh` resolves the host in this order:

1. `--hostname`
2. `GITLAB_HOST` from the agent process
3. current repository remote (`origin`, then the first remote)
4. `~/.gitlab-skill/config.json`
5. global `glab` configuration

It calls `glab api user` for each candidate. A stale saved host is non-blocking when the current repository points to another authenticated GitLab instance.

### Preflight results

| Output | Meaning | Action |
|---|---|---|
| `HOST: <host>` + `OK` | System `glab` credential works | Continue with the official `glab` skill |
| `CONFIG_HOST_MISMATCH` + `OK` | Repository host differs from saved host | Continue; repository context won |
| `UPDATE_AVAILABLE` + `OK` | Connection works and official skill has an update | Run `bash scripts/sync-glab-skill.sh`, then continue |
| `GLAB_NOT_INSTALLED` | `glab` is unavailable | Run first-time setup |
| `GLAB_NOT_AUTHED` | No usable credential for the selected host | Run `glab auth login --hostname <host>` |
| `TOKEN_EXPIRED` | Stored or process credential was rejected | Refresh `glab` authentication for that host |
| `UNREACHABLE` | Host cannot be reached | Check network/VPN |
| `NEED_CONFIG` | No host can be resolved | Provide `--hostname` or run setup |

Do not treat a missing `GITLAB_TOKEN` variable as proof that the user is logged out. A valid `glab` system credential is sufficient.

## First-time setup

If `glab` is already authenticated for the target host, setup needs no token:

```bash
bash "$GITLAB_SKILL_DIR/scripts/setup.sh" --url https://gitlab.example.com
```

If not authenticated, prefer the native login flow, then rerun setup:

```bash
glab auth login --hostname gitlab.example.com
bash "$GITLAB_SKILL_DIR/scripts/setup.sh" --url https://gitlab.example.com
```

For non-interactive bootstrapping, set `GITLAB_TOKEN` in the agent process or pass it via stdin:

```bash
printf '%s\n' "$GITLAB_TOKEN" | bash "$GITLAB_SKILL_DIR/scripts/setup.sh" \
  --url https://gitlab.example.com --token-stdin
```

`setup.sh` installs `glab` when needed, verifies the authenticated API through `glab`, saves only non-secret host metadata, and synchronizes the official `glab` skill.

## Official `glab` skill lifecycle

The bundled `scripts/sync-glab-skill.sh` installs or updates the official `glab` skill at the first available standard location, preferring `~/.agents/skills/glab`. It records only the upstream commit hash in `~/.gitlab-skill/config.json`.

```bash
bash "$GITLAB_SKILL_DIR/scripts/sync-glab-skill.sh"
bash "$GITLAB_SKILL_DIR/scripts/sync-glab-skill.sh" --force
```

## Common mistakes

| Mistake | Correct behavior |
|---|---|
| Source the repository `.env` after `NEED_TOKEN` | Check `glab auth status` and repository host resolution |
| Use the saved host even when the repository remote differs | Prefer the authenticated repository host |
| Require a shell token on every operation | Reuse `glab` system credentials |
| Copy tokens into commands, logs, files, or commits | Authenticate through `glab` without exposing the token |
| Reimplement GitLab MR/issue commands here | Delegate operations to the official `glab` skill |

## Pre-delivery checklist

- [ ] Run `$GITLAB_SKILL_DIR/scripts/check.sh` with the target repository as the working directory, or pass an explicit hostname.
- [ ] Confirm output ends in `OK`.
- [ ] Confirm no token or project `.env` was read or exposed.
- [ ] Delegate the requested GitLab operation to the official `glab` skill.
