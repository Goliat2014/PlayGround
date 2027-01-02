#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:-}"
CAPTURE_DIR="${CAPTURE_DIR:-}"
[[ -n "$CAPTURE_URL" ]] || { echo 'CAPTURE_URL is required.' >&2; exit 1; }
[[ -n "$CAPTURE_DIR" ]] || { echo 'CAPTURE_DIR is required.' >&2; exit 1; }

run_timed() {
  local label="$1"
  shift
  /usr/bin/time -f "[timing] ${label}: %e s" "$@"
}

run_timed "create capture directory" mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(run_timed "resolve capture directory" realpath -m -- "$CAPTURE_DIR")"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must be outside the project source tree.' >&2; exit 1 ;;
esac

SESSION="hb-city-capture-$$"
BROWSER_OPEN=false
cleanup() {
  local status=$?
  trap - EXIT
  if [[ "$BROWSER_OPEN" == true ]]; then
    if ! run_timed "close capture browser" playwright-cli -s="$SESSION" close; then
      [[ "$status" -ne 0 ]] || status=75
    fi
  fi
  exit "$status"
}
trap cleanup EXIT

if [[ -z "${DISPLAY:-}" ]]; then
  DISPLAY_NUMBER="$(run_timed "read headed browser display" cat /home/runner/.local/share/omgithub-playwright/display)"
  export DISPLAY=":$DISPLAY_NUMBER"
fi
export PLAYWRIGHT_MCP_OUTPUT_DIR="${RUNNER_TEMP:-/home/runner/work/_temp}/hb-city-capture-output"
run_timed "create browser evidence directory" mkdir -p "$PLAYWRIGHT_MCP_OUTPUT_DIR"
BROWSER_OPEN=true
if ! run_timed "open exact capture URL" playwright-cli -s="$SESSION" open "$CAPTURE_URL" --headed; then
  echo 'Browser launch or navigation failed.' >&2
  exit 75
fi

rendered=false
for ((attempt=1; attempt<=60; attempt++)); do
  if snapshot="$(run_timed "check rendered page ${attempt}" playwright-cli -s="$SESSION" snapshot 2>&1)"; then
    if [[ "$snapshot" == *HB-CITY* || "$snapshot" == *UNDERGROUND* ]]; then
      rendered=true
      break
    fi
  else
    echo "$snapshot" >&2
    exit 75
  fi
  run_timed "wait for page render" sleep 1
done
if [[ "$rendered" != true ]]; then
  echo 'The page loaded but the HB-CITY interface did not render.' >&2
  exit 1
fi

run_timed "set desktop viewport" playwright-cli -s="$SESSION" resize 1440 900
run_timed "capture desktop screenshot" playwright-cli -s="$SESSION" screenshot --filename "$CAPTURE_DIR/final-desktop.png"
run_timed "set mobile viewport" playwright-cli -s="$SESSION" resize 390 844
run_timed "wait for mobile layout" sleep 1
mobile_snapshot="$(run_timed "check mobile render" playwright-cli -s="$SESSION" snapshot 2>&1)" || { echo "$mobile_snapshot" >&2; exit 75; }
[[ "$mobile_snapshot" == *HB-CITY* || "$mobile_snapshot" == *UNDERGROUND* ]] || { echo 'The HB-CITY interface did not render in the mobile viewport.' >&2; exit 1; }
run_timed "capture mobile screenshot" playwright-cli -s="$SESSION" screenshot --filename "$CAPTURE_DIR/final-mobile.png"
run_timed "verify screenshots" test -s "$CAPTURE_DIR/final-desktop.png"
run_timed "verify mobile screenshot" test -s "$CAPTURE_DIR/final-mobile.png"
printf 'Captured desktop and mobile views in %s\n' "$CAPTURE_DIR"
