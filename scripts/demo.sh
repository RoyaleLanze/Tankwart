#!/usr/bin/env bash
# Prepares the course demo: local Supabase, emulator "tankwart-e2e", demo APK, location, app start.
# Usage: scripts/demo.sh [path/to/app.apk]   (default: newest app-release-*.apk in ~/tankwart-demo)
#        scripts/demo.sh stop                (stops functions serve, emulator, Supabase and the adb server)
set -euo pipefail

AVD_NAME="tankwart-e2e"
APP_ID="de.dhbw.tankwart"
APK_DIR="$HOME/tankwart-demo"
STUDIO_URL="http://127.0.0.1:54323"
FUNCTIONS_PROBE_URL="http://127.0.0.1:54321/functions/v1/prices"
FUNCTIONS_PID_FILE="$APK_DIR/functions-serve.pid"
FUNCTIONS_WAIT_TIMEOUT_S=60
WAIT_TIMEOUT_S=180
WAIT_STEP_S=10
# Stuttgart, as "lon lat" (the order `emu geo fix` expects)
GEO_LON="9.1829"
GEO_LAT="48.7758"

EMU_LOG=""
DB_RESET=false
FUNCTIONS_NOTE=""

cd "$(dirname "${BASH_SOURCE[0]}")/.."

die() { echo "FEHLER: $*" >&2; exit 1; }
step() { echo; echo "==> $*"; }

check_prerequisites() {
  step "Voraussetzungen prüfen"
  docker info >/dev/null 2>&1 || die "Docker läuft nicht. Bitte Docker starten und das Skript erneut ausführen."
  command -v adb >/dev/null || die "adb nicht gefunden (Android SDK platform-tools im PATH?)."
  command -v npx >/dev/null || die "npx nicht gefunden (Node.js installieren)."
  command -v curl >/dev/null || die "curl nicht gefunden (curl installieren)."
  command -v android >/dev/null || [ -x "$HOME/Android/Sdk/emulator/emulator" ] \
    || die "Weder 'android' noch ~/Android/Sdk/emulator/emulator gefunden."
  echo "Docker, adb, npx, curl und Emulator-Werkzeug sind vorhanden."
}

check_mock_mode() {
  step "Mock-Preise prüfen"
  # Tolerates CRLF line endings, trailing spaces and quotes around the value
  tr -d '\r' < supabase/functions/.env 2>/dev/null \
    | grep -Eq "^PRICES_MOCK=[\"']?true[\"']?[[:space:]]*$" \
    || die "In supabase/functions/.env fehlt 'PRICES_MOCK=true'. Datei aus .env.example kopieren bzw. den Wert setzen."
  echo "PRICES_MOCK=true ist gesetzt."
}

start_supabase() {
  step "Supabase prüfen"
  if npx supabase status >/dev/null 2>&1; then
    echo "Supabase läuft bereits."
    return
  fi
  # Output goes to a file: it contains local keys that should not appear on a shared screen
  local log
  log="$(mktemp /tmp/tankwart-supabase-start.XXXXXX.log)"
  echo "Supabase wird gestartet (Ausgabe in $log) ..."
  npx supabase start >"$log" 2>&1 || die "supabase start ist fehlgeschlagen. Siehe $log"
}

maybe_reset_db() {
  step "Datenbank"
  local answer=""
  read -r -p "Datenbank zurücksetzen (alle lokalen Daten außer Seed)? [j/N] " answer || true
  if [[ "$answer" == "j" || "$answer" == "J" ]]; then
    npx supabase db reset
    DB_RESET=true
  else
    echo "Datenbank bleibt unverändert."
  fi
}

# Succeeds if the prices function answers with any HTTP status below 500.
# 000 (no connection) and gateway errors (502/503/504) mean "not served".
functions_served() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -X POST \
    -H 'Content-Type: application/json' -d '{}' "$FUNCTIONS_PROBE_URL" || true)"
  [[ "$code" =~ ^[1-4][0-9][0-9]$ ]]
}

# Starts `functions serve` in its own process group (so stop can kill all children).
start_functions_serve() {
  local log waited=0
  log="$(mktemp /tmp/tankwart-functions.XXXXXX.log)"
  echo "Edge Functions werden gestartet (Ausgabe in $log) ..."
  setsid nohup npx supabase functions serve >"$log" 2>&1 &
  mkdir -p "$APK_DIR"
  echo "$!" >"$FUNCTIONS_PID_FILE"
  until functions_served; do
    [ "$waited" -lt "$FUNCTIONS_WAIT_TIMEOUT_S" ] \
      || die "Edge Functions antworten nicht nach ${FUNCTIONS_WAIT_TIMEOUT_S} s. Siehe $log"
    sleep 2
    waited=$((waited + 2))
    if [ $((waited % WAIT_STEP_S)) -eq 0 ]; then echo "warte auf Edge Functions ... (${waited} s)"; fi
  done
  FUNCTIONS_NOTE="vom Skript gestartet (PID $(cat "$FUNCTIONS_PID_FILE"), Log $log)"
}

check_functions() {
  step "Edge Functions prüfen"
  if functions_served; then
    FUNCTIONS_NOTE="liefen bereits"
    echo "Edge Functions laufen bereits."
  else
    start_functions_serve
  fi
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

start_emulator() {
  if command -v android >/dev/null; then
    android emulator start "$AVD_NAME"
  else
    EMU_LOG="$(mktemp /tmp/tankwart-emulator.XXXXXX.log)"
    nohup "$HOME/Android/Sdk/emulator/emulator" -avd "$AVD_NAME" >"$EMU_LOG" 2>&1 &
  fi
}

# Runs "$@" until it succeeds. Dies after WAIT_TIMEOUT_S, prints progress every WAIT_STEP_S.
wait_until() {
  local waited=0
  until "$@"; do
    [ "$waited" -lt "$WAIT_TIMEOUT_S" ] \
      || die "Emulator nicht bereit nach ${WAIT_TIMEOUT_S} s.${EMU_LOG:+ Emulator-Log: $EMU_LOG}"
    sleep 2
    waited=$((waited + 2))
    if [ $((waited % WAIT_STEP_S)) -eq 0 ]; then echo "warte auf Emulator ... (${waited} s)"; fi
  done
}

serial_found() { SERIAL="$(find_serial)"; [ -n "$SERIAL" ]; }

boot_completed() {
  [ "$(adb -s "$SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]
}

ensure_emulator() {
  step "Emulator $AVD_NAME"
  if ! serial_found; then
    echo "Emulator wird gestartet ..."
    start_emulator
    wait_until serial_found
  fi
  wait_until boot_completed
  echo "Emulator bereit: $SERIAL"
}

pick_apk() {
  if [ $# -gt 0 ]; then
    APK="$1"
  else
    # shellcheck disable=SC2012 # file names are our own, newest-first ordering needs ls -t
    APK="$(ls -t "$APK_DIR"/app-release-*.apk 2>/dev/null | head -n1 || true)"
  fi
  [ -n "$APK" ] && [ -f "$APK" ] \
    || die "Keine APK gefunden. Pfad als Argument übergeben oder app-release-*.apk nach $APK_DIR legen."
}

# Always reinstalls: a cold boot may restore an old snapshot build.
install_and_launch() {
  step "App installieren und starten"
  adb -s "$SERIAL" install -r "$APK"
  # After a DB reset the stored session is invalid: start logged out. pm clear also revokes permissions.
  if [ "$DB_RESET" = true ]; then
    adb -s "$SERIAL" shell pm clear "$APP_ID" >/dev/null
    echo "App-Daten gelöscht, bitte neu anmelden."
  fi
  # Comfort steps: a failure here must not abort the demo preparation
  adb -s "$SERIAL" shell cmd connectivity airplane-mode disable || true
  adb -s "$SERIAL" shell svc wifi enable || true
  adb -s "$SERIAL" shell svc data enable || true
  adb -s "$SERIAL" shell pm grant "$APP_ID" android.permission.ACCESS_FINE_LOCATION || true
  adb -s "$SERIAL" shell pm grant "$APP_ID" android.permission.ACCESS_COARSE_LOCATION || true
  adb -s "$SERIAL" emu geo fix "$GEO_LON" "$GEO_LAT" >/dev/null || true
  # A leftover UiAutomation session of the android CLI blocks other drivers (harmless to stop)
  adb -s "$SERIAL" shell am force-stop com.android.cli.interact.instrumentation || true
  adb -s "$SERIAL" shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
}

# Reads seed user A's login from the comment in supabase/seed.sql (single source of truth).
print_seed_login() {
  local email="" password=""
  read -r email password < <(sed -n -E \
    's|^--[[:space:]]+(nutzer-a@[^[:space:]]+)[[:space:]]+/[[:space:]]+([^[:space:]]+).*|\1 \2|p' \
    supabase/seed.sql | head -n 1) || true
  if [ -n "$email" ] && [ -n "$password" ]; then
    echo "E-Mail:          $email"
    echo "Passwort:        $password"
  else
    echo "Login: Seed-Nutzer A (Zugangsdaten in supabase/seed.sql)"
  fi
}

print_summary() {
  step "Fertig"
  echo "Emulator:        $SERIAL ($AVD_NAME)"
  echo "APK:             $APK"
  echo "Standort:        Stuttgart"
  echo "Supabase Studio: $STUDIO_URL"
  print_seed_login
  echo "Edge Functions:  $FUNCTIONS_NOTE"
  echo "Zum Beenden:     ./scripts/demo.sh stop"
}

stop_functions_serve() {
  local pid=""
  [ -f "$FUNCTIONS_PID_FILE" ] && pid="$(cat "$FUNCTIONS_PID_FILE")"
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    kill -- "-$pid" 2>/dev/null || kill "$pid" || true
    echo "functions serve gestoppt (PID $pid)."
  else
    echo "Kein vom Skript gestartetes functions serve aktiv."
  fi
  rm -f "$FUNCTIONS_PID_FILE"
}

stop_emulator() {
  local serial
  serial="$(find_serial || true)"
  if [ -z "$serial" ]; then
    echo "Emulator $AVD_NAME läuft nicht."
    return
  fi
  { command -v android >/dev/null && android emulator stop "$AVD_NAME"; } \
    || adb -s "$serial" emu kill || true
  echo "Emulator $AVD_NAME gestoppt."
}

stop_all() {
  step "Alles stoppen"
  stop_functions_serve
  stop_emulator
  npx supabase stop || true
  echo "Supabase gestoppt (Daten bleiben erhalten)."
  adb kill-server || true
  echo "adb-Server gestoppt."
  echo "Alles gestoppt."
}

main() {
  check_prerequisites
  check_mock_mode
  start_supabase
  maybe_reset_db
  check_functions
  ensure_emulator
  pick_apk "$@"
  install_and_launch
  print_summary
}

case "${1:-}" in
  stop) stop_all ;;
  *) main "$@" ;;
esac
