#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CHECK_SCRIPT="$SCRIPT_DIR/check.sh"
TEST_ROOT="$(mktemp -d)"
trap 'rm -rf "$TEST_ROOT"' EXIT

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

assert_contains() {
  local haystack="$1" needle="$2"
  [[ "$haystack" == *"$needle"* ]] || fail "expected output to contain '$needle': $haystack"
}

assert_not_contains() {
  local haystack="$1" needle="$2"
  [[ "$haystack" != *"$needle"* ]] || fail "expected output not to contain '$needle': $haystack"
}

new_fixture() {
  local name="$1"
  FIXTURE="$TEST_ROOT/$name"
  HOME_DIR="$FIXTURE/home"
  BIN_DIR="$FIXTURE/bin"
  REPO_DIR="$FIXTURE/repo"
  GLAB_CALLS="$FIXTURE/glab-calls.log"
  mkdir -p "$HOME_DIR/.gitlab-skill" "$BIN_DIR" "$REPO_DIR"

  printf '%s\n' \
    '{' \
    '  "url": "https://gitlab.com",' \
    '  "hostname": "gitlab.com",' \
    '  "glab_skill_commit": "test-commit"' \
    '}' > "$HOME_DIR/.gitlab-skill/config.json"

  printf '%s\n' \
    '#!/usr/bin/env bash' \
    'set -euo pipefail' \
    'printf "%s\n" "$*" >> "$GLAB_CALLS"' \
    'if [[ -n "${GITLAB_TOKEN:-}" ]]; then printf "GITLAB_TOKEN=%s\n" "$GITLAB_TOKEN" >> "$GLAB_CALLS"; fi' \
    'case "${1:-} ${2:-}" in' \
    '  "auth status") exit "${FAKE_AUTH_EXIT:-0}" ;;' \
    '  "api user") exit "${FAKE_API_EXIT:-0}" ;;' \
    '  *) exit 0 ;;' \
    'esac' > "$BIN_DIR/glab"
  chmod +x "$BIN_DIR/glab"

  printf '%s\n' \
    '#!/usr/bin/env bash' \
    'exit 1' > "$BIN_DIR/curl"
  chmod +x "$BIN_DIR/curl"
}

run_check() {
  local cwd="$1"
  shift
  local output status
  set +e
  output=$(cd "$cwd" && env -u GITLAB_TOKEN \
    HOME="$HOME_DIR" \
    PATH="$BIN_DIR:$PATH" \
    GLAB_CALLS="$GLAB_CALLS" \
    "$@" \
    bash "$CHECK_SCRIPT" 2>&1)
  status=$?
  set -e
  CHECK_OUTPUT="$output"
  CHECK_STATUS="$status"
}

test_repository_host_and_stored_glab_auth_win_over_stale_config() {
  new_fixture "repo-host"
  git -C "$REPO_DIR" init -q
  git -C "$REPO_DIR" remote add origin git@gitlab.gz.cvte.cn:llm-aigc/openagent.git

  run_check "$REPO_DIR"

  [[ "$CHECK_STATUS" -eq 0 ]] || fail "check exited $CHECK_STATUS: $CHECK_OUTPUT"
  assert_contains "$CHECK_OUTPUT" "OK"
  assert_contains "$(cat "$GLAB_CALLS")" "--hostname gitlab.gz.cvte.cn"
  assert_not_contains "$CHECK_OUTPUT" "NEED_TOKEN"
}

test_check_never_sources_project_dotenv() {
  new_fixture "no-dotenv"
  git -C "$REPO_DIR" init -q
  git -C "$REPO_DIR" remote add origin https://gitlab.example.com/group/project.git
  printf '%s\n' 'GITLAB_TOKEN=must-not-be-read' > "$REPO_DIR/.env"

  run_check "$REPO_DIR" FAKE_AUTH_EXIT=1 FAKE_API_EXIT=1

  assert_not_contains "$CHECK_OUTPUT" "must-not-be-read"
  assert_not_contains "$(cat "$GLAB_CALLS")" "must-not-be-read"
  assert_not_contains "$CHECK_OUTPUT" "NEED_TOKEN"
  assert_contains "$(cat "$GLAB_CALLS")" "--hostname gitlab.example.com"
}

test_config_host_is_fallback_outside_git_repository() {
  new_fixture "config-fallback"

  run_check "$FIXTURE"

  [[ "$CHECK_STATUS" -eq 0 ]] || fail "check exited $CHECK_STATUS: $CHECK_OUTPUT"
  assert_contains "$CHECK_OUTPUT" "OK"
  assert_contains "$(cat "$GLAB_CALLS")" "--hostname gitlab.com"
}

test_repository_host_and_stored_glab_auth_win_over_stale_config
test_check_never_sources_project_dotenv
test_config_host_is_fallback_outside_git_repository

echo "PASS: gitlab check regression suite"
