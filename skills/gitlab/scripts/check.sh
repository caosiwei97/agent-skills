#!/usr/bin/env bash
# check.sh — Pre-operation connectivity & auth check for GitLab skill
# Usage: bash check.sh [--hostname gitlab.example.com]
#
# Auth is delegated to glab. glab resolves credentials from the process
# environment or its system credential store; this script never reads project
# .env files and never handles a token directly.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CONFIG_DIR="$HOME/.gitlab-skill"
CONFIG_FILE="$CONFIG_DIR/config.json"
EXPLICIT_HOST=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --hostname)
      [[ $# -ge 2 ]] || { echo "ERROR: --hostname requires a value"; exit 1; }
      EXPLICIT_HOST="$2"
      shift 2
      ;;
    *)
      echo "UNKNOWN_ARG: $1"
      exit 1
      ;;
  esac
done

if ! command -v glab &>/dev/null; then
  echo "GLAB_NOT_INSTALLED"
  exit 1
fi

read_json_field() {
  local file="$1" field="$2"
  [[ -f "$file" ]] || return 0
  if command -v jq &>/dev/null; then
    jq -r ".$field // empty" "$file" 2>/dev/null || true
  else
    grep -o "\"$field\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" "$file" 2>/dev/null | \
      sed "s/\"$field\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\"/\1/" | head -1
  fi
}

hostname_from_remote() {
  local remote="$1" authority
  case "$remote" in
    *://*)
      authority="${remote#*://}"
      authority="${authority%%/*}"
      authority="${authority##*@}"
      printf '%s\n' "${authority%%:*}"
      ;;
    *@*:*)
      authority="${remote#*@}"
      printf '%s\n' "${authority%%:*}"
      ;;
    *)
      return 1
      ;;
  esac
}

repository_hostname() {
  local remote remote_name
  git rev-parse --is-inside-work-tree >/dev/null 2>&1 || return 0
  remote=$(git remote get-url origin 2>/dev/null || true)
  if [[ -z "$remote" ]]; then
    remote_name=$(git remote 2>/dev/null | head -1)
    [[ -n "$remote_name" ]] && remote=$(git remote get-url "$remote_name" 2>/dev/null || true)
  fi
  [[ -n "$remote" ]] && hostname_from_remote "$remote" || true
}

add_candidate() {
  local candidate="$1" existing
  [[ -n "$candidate" ]] || return 0
  for existing in "${HOST_CANDIDATES[@]:-}"; do
    [[ "$existing" == "$candidate" ]] && return 0
  done
  HOST_CANDIDATES+=("$candidate")
}

CONFIG_HOST=$(read_json_field "$CONFIG_FILE" "hostname")
REPOSITORY_HOST=$(repository_hostname)
GLOBAL_GLAB_HOST=$(glab config get host --global 2>/dev/null || true)
HOST_CANDIDATES=()

if [[ -n "$EXPLICIT_HOST" ]]; then
  add_candidate "$EXPLICIT_HOST"
elif [[ -n "${GITLAB_HOST:-}" ]]; then
  add_candidate "$GITLAB_HOST"
else
  add_candidate "$REPOSITORY_HOST"
  add_candidate "$CONFIG_HOST"
  add_candidate "$GLOBAL_GLAB_HOST"
fi

if [[ "${#HOST_CANDIDATES[@]}" -eq 0 ]]; then
  echo "NEED_CONFIG"
  echo "No GitLab host found from --hostname, GITLAB_HOST, repository remote, skill config, or glab config."
  exit 1
fi

SELECTED_HOST=""
FIRST_FAILURE=""
for candidate in "${HOST_CANDIDATES[@]}"; do
  set +e
  api_output=$(glab api user --hostname "$candidate" --silent 2>&1)
  api_status=$?
  set -e
  if [[ "$api_status" -eq 0 ]]; then
    SELECTED_HOST="$candidate"
    break
  fi
  [[ -n "$FIRST_FAILURE" ]] || FIRST_FAILURE="$api_output"
done

if [[ -z "$SELECTED_HOST" ]]; then
  TARGET_HOST="${HOST_CANDIDATES[0]}"
  if echo "$FIRST_FAILURE" | grep -qiE '401|unauthorized|token.*(expired|invalid)|invalid.*token'; then
    echo "TOKEN_EXPIRED"
    echo "GitLab rejected the credential for $TARGET_HOST. Refresh glab authentication for that host."
  elif echo "$FIRST_FAILURE" | grep -qiE 'could not resolve|connection refused|no such host|timed out|timeout|network is unreachable'; then
    echo "UNREACHABLE"
    echo "Cannot reach $TARGET_HOST. Check network/VPN."
  else
    echo "GLAB_NOT_AUTHED"
    echo "glab has no usable credential for $TARGET_HOST."
    echo "Run: glab auth login --hostname $TARGET_HOST"
  fi
  exit 1
fi

check_glab_skill_update() {
  local local_hash remote_hash raw
  local_hash=$(read_json_field "$CONFIG_FILE" "glab_skill_commit")

  raw=$(curl -sfL --connect-timeout 5 --max-time 10 \
    "https://gitlab.com/api/v4/projects/gitlab-org%2Fai%2Fskills/repository/commits?path=skills/glab&per_page=1" 2>/dev/null) || return 0
  [[ -n "$raw" ]] || return 0

  if command -v jq &>/dev/null; then
    remote_hash=$(echo "$raw" | jq -r '.[0].id // empty' 2>/dev/null || true)
  else
    remote_hash=$(echo "$raw" | sed -n 's/.*"id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)
  fi

  [[ -z "$remote_hash" || "$local_hash" == "$remote_hash" ]] && return 0
  echo "UPDATE_AVAILABLE"
  echo "Official glab skill has a new version (remote: ${remote_hash:0:8}, local: ${local_hash:-(none)})."
  echo "Run: bash $SCRIPT_DIR/sync-glab-skill.sh"
}

echo "HOST: $SELECTED_HOST"
if [[ -n "$REPOSITORY_HOST" && -n "$CONFIG_HOST" && "$REPOSITORY_HOST" != "$CONFIG_HOST" && "$SELECTED_HOST" == "$REPOSITORY_HOST" ]]; then
  echo "CONFIG_HOST_MISMATCH: using repository host $REPOSITORY_HOST instead of saved host $CONFIG_HOST"
fi
check_glab_skill_update
echo "OK"
