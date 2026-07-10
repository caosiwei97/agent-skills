#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SETUP_SCRIPT="$SCRIPT_DIR/setup.sh"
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

HOME_DIR="$TEST_ROOT/home"
BIN_DIR="$TEST_ROOT/bin"
CALLS="$TEST_ROOT/calls.log"
mkdir -p "$HOME_DIR" "$BIN_DIR"

printf '%s\n' \
  '#!/bin/bash' \
  'set -euo pipefail' \
  'printf "glab %s\n" "$*" >> "$CALLS"' \
  'case "${1:-} ${2:-}" in' \
  '  "api user") exit 0 ;;' \
  '  "auth login") exit 99 ;;' \
  '  "version ") echo "glab test"; exit 0 ;;' \
  '  *) exit 0 ;;' \
  'esac' > "$BIN_DIR/glab"
chmod +x "$BIN_DIR/glab"

printf '%s\n' \
  '#!/bin/bash' \
  'printf "bash %s\n" "$*" >> "$CALLS"' \
  'exit 0' > "$BIN_DIR/bash"
chmod +x "$BIN_DIR/bash"

printf '%s\n' \
  '#!/bin/bash' \
  'exit 1' > "$BIN_DIR/curl"
chmod +x "$BIN_DIR/curl"

set +e
OUTPUT=$(env -u GITLAB_TOKEN \
  HOME="$HOME_DIR" \
  PATH="$BIN_DIR:$PATH" \
  CALLS="$CALLS" \
  /bin/bash "$SETUP_SCRIPT" --url https://gitlab.example.com 2>&1)
STATUS=$?
set -e

[[ "$STATUS" -eq 0 ]] || fail "setup exited $STATUS: $OUTPUT"
assert_contains "$OUTPUT" "SETUP_COMPLETE"
assert_not_contains "$OUTPUT" ".env"
assert_contains "$(cat "$CALLS")" "glab api user --hostname gitlab.example.com --silent"
assert_not_contains "$(cat "$CALLS")" "glab auth login"

CONFIG="$HOME_DIR/.gitlab-skill/config.json"
[[ -f "$CONFIG" ]] || fail "config was not created"
assert_contains "$(cat "$CONFIG")" '"hostname": "gitlab.example.com"'

set +e
UNSAFE_OUTPUT=$(env -u GITLAB_TOKEN \
  HOME="$HOME_DIR" \
  PATH="$BIN_DIR:$PATH" \
  CALLS="$CALLS" \
  /bin/bash "$SETUP_SCRIPT" --url https://gitlab.example.com --token must-not-appear 2>&1)
UNSAFE_STATUS=$?
set -e

[[ "$UNSAFE_STATUS" -ne 0 ]] || fail "unsafe --token argument was accepted"
assert_contains "$UNSAFE_OUTPUT" "--token-stdin"
assert_not_contains "$UNSAFE_OUTPUT" "must-not-appear"

echo "PASS: gitlab setup regression suite"
