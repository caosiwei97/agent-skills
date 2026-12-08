#!/usr/bin/env bash
set -euo pipefail

# 将仓库内所有 skills/* 软链接到本机通用 Agent Skill 目录（~/.agents/skills 与 ~/.claude/skills），
# 保证 Claude Code、Codex、OpenCode、Antigravity 等本地工具始终实时同步仓库最新版本。

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS_SRC="${REPO_ROOT}/skills"
TARGETS=(
  "${HOME}/.agents/skills"
  "${HOME}/.claude/skills"
)

FORCE=0
DRY_RUN=0

for arg in "$@"; do
  case "$arg" in
    --force|-f) FORCE=1 ;;
    --dry-run|-n) DRY_RUN=1 ;;
    -h|--help)
      echo "Usage: $0 [--force] [--dry-run]"
      echo "  --force    替换已存在的旧静态目录副本（建议先确认本地无未提交改动）"
      echo "  --dry-run  仅打印将执行的操作，不修改文件系统"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

for target_dir in "${TARGETS[@]}"; do
  if [[ "$DRY_RUN" -eq 0 ]]; then
    mkdir -p "$target_dir"
  fi
  echo "==> Syncing to ${target_dir}"

  # 自动清理指向本仓库但已重命名/删除的悬空旧软链
  if [[ -d "$target_dir" ]]; then
    for existing in "${target_dir}"/*; do
      [[ -L "$existing" ]] || continue
      link_target="$(readlink "$existing")"
      if [[ "$link_target" == "${SKILLS_SRC}/"* && ! -e "$existing" ]]; then
        if [[ "$DRY_RUN" -eq 1 ]]; then
          echo "  [dry-run] prune broken symlink ${existing} -> ${link_target}"
        else
          rm -f "$existing"
          echo "  [pruned] $(basename "$existing") (broken symlink -> ${link_target})"
        fi
      fi
    done
  fi

  for skill_dir in "${SKILLS_SRC}"/*; do
    [[ -d "$skill_dir" && -f "${skill_dir}/SKILL.md" ]] || continue
    name="$(basename "$skill_dir")"
    dest="${target_dir}/${name}"

    if [[ -L "$dest" ]]; then
      current="$(readlink "$dest")"
      if [[ "$current" == "$skill_dir" ]]; then
        echo "  [ok] ${name} -> already linked"
        continue
      fi
      if [[ "$DRY_RUN" -eq 1 ]]; then
        echo "  [dry-run] relink ${dest} -> ${skill_dir} (was ${current})"
      else
        rm -f "$dest"
        ln -s "$skill_dir" "$dest"
        echo "  [relinked] ${name} -> ${skill_dir}"
      fi
    elif [[ -e "$dest" ]]; then
      if [[ "$FORCE" -eq 1 ]]; then
        if [[ "$DRY_RUN" -eq 1 ]]; then
          echo "  [dry-run] replace copy ${dest} -> ${skill_dir}"
        else
          rm -rf "$dest"
          ln -s "$skill_dir" "$dest"
          echo "  [replaced] ${name} (old static copy -> symlink)"
        fi
      else
        echo "  [skip] ${name} exists as a static directory (re-run with --force to replace with symlink)"
      fi
    else
      if [[ "$DRY_RUN" -eq 1 ]]; then
        echo "  [dry-run] link ${dest} -> ${skill_dir}"
      else
        ln -s "$skill_dir" "$dest"
        echo "  [linked] ${name} -> ${skill_dir}"
      fi
    fi
  done
done
