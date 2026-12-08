#!/usr/bin/env bash
# Windows counterpart: scripts/e2e.ps1. If this script changes, update e2e.ps1 as well.
# Builds the E2E release build and runs Maestro flows on the emulator "tankwart-e2e" (see e2e/README.md).
# Usage: scripts/e2e.sh [--no-build] [flow ...]
#        flow = number ("02") or file name, also shortened ("04-stats", "04-stats.yaml"); without flows all run.
#        --no-build installs the existing APK instead of building one.
set -euo pipefail

AVD_NAME="tankwart-e2e"
AVD_CONFIG="${ANDROID_AVD_HOME:-$HOME/.android/avd}/$AVD_NAME.avd/config.ini"
APK="android/app/build/outputs/apk/release/app-release.apk"
FLOW_DIR="e2e"
FUNCTIONS_PROBE_URL="http://127.0.0.1:54321/functions/v1/prices"
EXPECTED_SUPABASE_URL="http://10.0.2.2:54321"
# logflare and vector (analytics) are not needed for the flows
SUPABASE_EXCLUDED="logflare,vector"
# Stuttgart, as "lon lat" (the order `emu geo fix` expects)
GEO_LON="9.18"
GEO_LAT="48.78"
WAIT_TIMEOUT_S=180
FUNCTIONS_WAIT_TIMEOUT_S=60
WAIT_STEP_S=10
POLL_INTERVAL_S=2
HTTP_TIMEOUT_S=5
LOG_TAIL_LINES=8
# Lines that may carry keys, tokens or connection strings; hidden in the error output
SECRET_LINE_PATTERN='sb_secret|sb_publishable|eyJ|service_role|postgresql://'

BUILD="yes"
FLOWS=()
SERIAL=""
ANON_KEY=""
EMU_LOG=""
KEYBOARD_TOUCHED=""
FUNCTIONS_PID=""
FUNCTIONS_LOG=""

cd "$(dirname "${BASH_SOURCE[0]}")/.."
[ -x "$HOME/.maestro/bin/maestro" ] && PATH="$HOME/.maestro/bin:$PATH"

die() { echo "ERROR: $*" >&2; exit 1; }
step() { echo; echo "==> $*"; }

# Soft keyboard on (hw.keyboard=no) is only wanted during the run; the emulator reads it at start.
set_keyboard() {
  KEYBOARD_TOUCHED="yes"
  if grep -q '^hw\.keyboard=' "$AVD_CONFIG"; then
    sed -i "s/^hw\.keyboard=.*/hw.keyboard=$1/" "$AVD_CONFIG"
  else
    # The AVD config may lack the line; add it (after a line break if the file does not end with one)
    [ -z "$(tail -c1 "$AVD_CONFIG")" ] || echo >>"$AVD_CONFIG"
    echo "hw.keyboard=$1" >>"$AVD_CONFIG"
  fi
}

# shellcheck disable=SC2329 # called by the EXIT trap
# Runs on every exit, also after Ctrl-C or an error: the AVD config must end with hw.keyboard=yes.
restore_keyboard() {
  [ -z "$KEYBOARD_TOUCHED" ] || set_keyboard yes
}

# shellcheck disable=SC2329 # called by the EXIT trap
# Stops the `functions serve` started by this script (its whole process group).
stop_functions() {
  [ -z "$FUNCTIONS_PID" ] || kill -- "-$FUNCTIONS_PID" 2>/dev/null || true
}

# shellcheck disable=SC2329 # called by the signal and EXIT traps
cleanup() {
  restore_keyboard
  stop_functions
}
trap cleanup EXIT
trap 'exit 130' INT TERM

parse_args() {
  local arg
  for arg in "$@"; do
    case "$arg" in
      --no-build) BUILD="" ;;
      -*) die "Unknown option: $arg (allowed: --no-build)" ;;
      *) FLOWS+=("$arg") ;;
    esac
  done
}

# Turns "02", "2", "04-stats" or "04-stats.yaml" into a flow path; dies unless exactly one flow matches.
resolve_flow() {
  local arg="${1%.yaml}" match=()
  arg="${arg#"$FLOW_DIR"/}"
  [[ "$arg" =~ ^[0-9]+$ ]] && arg="$(printf '%02d-' "$((10#$arg))")"
  # shellcheck disable=SC2206 # the glob is meant to expand here
  match=($FLOW_DIR/$arg*.yaml)
  [ "${#match[@]}" -eq 1 ] && [ -f "${match[0]}" ] \
    || die "Flow '$1' not found or ambiguous (expected: $FLOW_DIR/NN-name.yaml)."
  echo "${match[0]}"
}

resolve_flows() {
  local arg
  if [ "${#FLOWS[@]}" -eq 0 ]; then
    FLOWS=("$FLOW_DIR"/[0-9][0-9]-*.yaml)
    [ -f "${FLOWS[0]}" ] || die "No flows found in $FLOW_DIR (expected: $FLOW_DIR/NN-name.yaml)."
  else
    for arg in "${!FLOWS[@]}"; do FLOWS[arg]="$(resolve_flow "${FLOWS[arg]}")"; done
  fi
}

# Succeeds if the env file has the line KEY=value; tolerates CRLF line endings, trailing spaces and quotes.
env_has() {
  local key="${2%%=*}" value="${2#*=}"
  value="${value//./\\.}"
  tr -d '\r' <"$1" | grep -E "^${key}=[\"']?${value}[\"']?[[:space:]]*$" >/dev/null
}

check_prerequisites() {
  step "Checking prerequisites"
  docker info >/dev/null 2>&1 || die "Docker is not running. Start Docker and run the script again."
  command -v adb >/dev/null || die "adb not found (Android SDK platform-tools on PATH?)."
  command -v maestro >/dev/null || die "maestro not found (~/.maestro/bin on PATH?)."
  command -v npx >/dev/null || die "npx not found (install Node.js)."
  command -v curl >/dev/null || die "curl not found (install curl)."
  command -v setsid >/dev/null || die "setsid not found (needs Linux or WSL)."
  command -v android >/dev/null || [ -x "$HOME/Android/Sdk/emulator/emulator" ] \
    || die "Neither 'android' nor ~/Android/Sdk/emulator/emulator found."
  [ -f "$AVD_CONFIG" ] || die "AVD config $AVD_CONFIG is missing (is the AVD $AVD_NAME created?)."
  [ -f .env ] || die ".env is missing (copy it from .env.example)."
  [ -f supabase/functions/.env ] || die "supabase/functions/.env is missing (copy it from .env.example)."
  env_has supabase/functions/.env "PRICES_MOCK=true" \
    || die "supabase/functions/.env must contain 'PRICES_MOCK=true'."
  if [ -n "$BUILD" ]; then
    # The URL is baked into the bundle at build time
    env_has .env "EXPO_PUBLIC_SUPABASE_URL=$EXPECTED_SUPABASE_URL" \
      || die ".env must contain EXPO_PUBLIC_SUPABASE_URL=$EXPECTED_SUPABASE_URL (the emulator address of the local Supabase)."
  elif [ ! -f "$APK" ]; then
    die "No APK at $APK. Without --no-build it is built."
  fi
  echo "Docker, adb, maestro, npx, curl, setsid, .env and PRICES_MOCK=true are fine."
}

print_log_tail() {
  echo "Last lines of the output:" >&2
  tail -n "$LOG_TAIL_LINES" "$1" | grep -viE "$SECRET_LINE_PATTERN" >&2 || true
}

# Succeeds only if the prices handler itself answers. With the anon key (valid JWT, no user)
# it replies 401 {"error":"unauthorized"}; gateway errors and "Function not found" differ.
functions_served() {
  local body
  body="$(curl -s --max-time "$HTTP_TIMEOUT_S" -X POST -H 'Content-Type: application/json' \
    -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY" -d '{}' \
    "$FUNCTIONS_PROBE_URL" || true)"
  [[ "$body" == *'"error":"unauthorized"'* ]]
}

start_supabase() {
  step "Checking Supabase"
  if npx supabase status >/dev/null 2>&1; then
    echo "Supabase is already running."
  else
    # Output goes to a file: it contains local keys that should not appear on a shared screen
    local log
    log="$(mktemp /tmp/tankwart-supabase-start.XXXXXX.log)"
    echo "Starting Supabase (output in $log) ..."
    npx supabase start -x "$SUPABASE_EXCLUDED" >"$log" 2>&1 \
      || { print_log_tail "$log"; die "supabase start failed. See $log"; }
  fi
  ANON_KEY="$(npx supabase status -o env 2>/dev/null | sed -n 's/^ANON_KEY="\(.*\)"$/\1/p')"
  [ -n "$ANON_KEY" ] || die "Cannot read the anon key (npx supabase status -o env)."
  serve_functions
}

# `supabase status` also succeeds without a running edge runtime (container missing or stopped),
# so the function is probed. If it does not answer, it is served from here and stopped on exit.
serve_functions() {
  if ! functions_served; then
    FUNCTIONS_LOG="$(mktemp /tmp/tankwart-functions.XXXXXX.log)"
    echo "Edge function does not respond, starting 'supabase functions serve' (log: $FUNCTIONS_LOG) ..."
    # Own session, so that the whole process group (npx, CLI) can be stopped on exit
    setsid npx supabase functions serve >"$FUNCTIONS_LOG" 2>&1 &
    FUNCTIONS_PID=$!
  fi
  wait_until "edge function" "$FUNCTIONS_WAIT_TIMEOUT_S" \
    "${FUNCTIONS_LOG:+Log: $FUNCTIONS_LOG}" functions_served
}

build_app() {
  step "E2E release build"
  E2E=1 npx expo prebuild -p android --clean --no-install
  (cd android && ./gradlew assembleRelease)
}

# wait_until <label> <timeout s> <hint> <command...>: polls until the command succeeds, else dies with the hint.
wait_until() {
  local label="$1" timeout="$2" hint="$3" waited=0
  shift 3
  until "$@"; do
    [ "$waited" -lt "$timeout" ] || die "$label not ready after ${timeout} s. $hint"
    sleep "$POLL_INTERVAL_S"
    waited=$((waited + POLL_INTERVAL_S))
    if [ $((waited % WAIT_STEP_S)) -eq 0 ]; then echo "waiting for $label ... (${waited} s)"; fi
  done
}

# Prints the serial of the running emulator with the given AVD name, or nothing.
find_serial() {
  local serial
  for serial in $(adb devices | awk '/^emulator-[0-9]+[[:space:]]+device/ {print $1}'); do
    if [ "$(adb -s "$serial" emu avd name 2>/dev/null | head -n1 | tr -d '\r')" = "$AVD_NAME" ]; then
      echo "$serial"
      return
    fi
  done
}

serial_found() { SERIAL="$(find_serial)"; [ -n "$SERIAL" ]; }
# shellcheck disable=SC2329 # called indirectly via wait_until
serial_gone() { [ -z "$(find_serial)" ]; }

# shellcheck disable=SC2329 # called indirectly via wait_until
boot_completed() {
  [ "$(adb -s "$SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]
}

# The built-in hardware keyboard (qwerty2) only exists while the emulator runs with hw.keyboard=yes.
hardware_keyboard_active() {
  local dump
  dump="$(adb -s "$SERIAL" shell dumpsys input 2>/dev/null || true)"
  [[ "$dump" == *qwerty2* ]]
}

start_emulator() {
  if command -v android >/dev/null; then
    android emulator start "$AVD_NAME"
  else
    EMU_LOG="$(mktemp /tmp/tankwart-emulator.XXXXXX.log)"
    nohup "$HOME/Android/Sdk/emulator/emulator" -avd "$AVD_NAME" >"$EMU_LOG" 2>&1 &
  fi
}

stop_emulator() {
  { command -v android >/dev/null && android emulator stop "$AVD_NAME"; } || adb -s "$SERIAL" emu kill
  wait_until "emulator shutdown" "$WAIT_TIMEOUT_S" "Stop the emulator manually." serial_gone
  SERIAL=""
}

ensure_emulator() {
  step "Emulator $AVD_NAME (soft keyboard on)"
  set_keyboard no
  # An emulator that is still booting is awaited first: dumpsys input only tells once it is up
  if serial_found; then
    wait_until "emulator boot" "$WAIT_TIMEOUT_S" "" boot_completed
    if hardware_keyboard_active; then
      echo "Emulator $SERIAL runs with the hardware keyboard, restarting ..."
      stop_emulator
    fi
  fi
  if [ -z "$SERIAL" ]; then
    echo "Starting emulator ..."
    start_emulator
    wait_until "emulator" "$WAIT_TIMEOUT_S" "${EMU_LOG:+Emulator log: $EMU_LOG}" serial_found
  fi
  wait_until "emulator boot" "$WAIT_TIMEOUT_S" "${EMU_LOG:+Emulator log: $EMU_LOG}" boot_completed
  ! hardware_keyboard_active \
    || die "Emulator $SERIAL still has the hardware keyboard (snapshot?). Stop it with 'android emulator stop $AVD_NAME' and start again."
  echo "Emulator ready: $SERIAL"
}

# Always reinstalls: a cold boot may restore an old snapshot build.
prepare_device() {
  step "Installing app"
  adb -s "$SERIAL" install -r "$APK"
  # A leftover UiAutomation session of the android CLI keeps the Maestro driver from starting
  adb -s "$SERIAL" shell am force-stop com.android.cli.interact.instrumentation
  adb -s "$SERIAL" emu geo fix "$GEO_LON" "$GEO_LAT" >/dev/null
}

# Runs every flow, collects "name|result|seconds" lines in RESULTS and returns 1 if any flow failed.
run_flows() {
  local flow start code failed=0
  RESULTS=()
  for flow in "${FLOWS[@]}"; do
    step "Flow $(basename "$flow")"
    start=$SECONDS
    code=0
    maestro --device "$SERIAL" test "$flow" || code=$?
    if [ "$code" -eq 0 ]; then
      RESULTS+=("$(basename "$flow")|bestanden|$((SECONDS - start))")
    else
      RESULTS+=("$(basename "$flow")|FEHLGESCHLAGEN|$((SECONDS - start))")
      failed=1
    fi
  done
  return "$failed"
}

print_summary() {
  local row
  step "Result"
  printf '%-45s %-16s %s\n' "Flow" "Result" "Duration"
  for row in "${RESULTS[@]}"; do
    IFS='|' read -r name result seconds <<<"$row"
    printf '%-45s %-16s %s s\n' "$name" "$result" "$seconds"
  done
}

main() {
  parse_args "$@"
  resolve_flows
  check_prerequisites
  start_supabase
  # Before the build, so that a failing keyboard check does not show up only after minutes of Gradle
  ensure_emulator
  if [ -n "$BUILD" ]; then build_app; fi
  prepare_device
  local status=0
  run_flows || status=$?
  print_summary
  exit "$status"
}

main "$@"
