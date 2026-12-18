#!/usr/bin/env bash
# Windows counterpart: scripts/demo.ps1. If this script changes, update demo.ps1 as well.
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
POLL_INTERVAL_S=2
HTTP_TIMEOUT_S=5
PORT_WAIT_TIMEOUT_S=15
PORT_WAIT_STEP_S=5
# Right after a cold boot adb may report "device offline" for a moment; the app start is retried
LAUNCH_ATTEMPTS=5
LAUNCH_RETRY_DELAY_S=3
CONFIG_TOML="supabase/config.toml"
# config.toml sections whose host port must be free before `supabase start`
PORT_SECTIONS=(api db studio)
# Not needed for the demo: logflare and vector (analytics). mailpit is added if e-mail confirmation is off.
SUPABASE_EXCLUDED="logflare,vector"
LOG_TAIL_LINES=8
# Lines that may carry keys, tokens or connection strings; hidden in the error output
SECRET_LINE_PATTERN='sb_secret|sb_publishable|eyJ|service_role|postgresql://'
# Stuttgart, as "lon lat" (the order `emu geo fix` expects)
GEO_LON="9.1829"
GEO_LAT="48.7758"

EMU_LOG=""
ANON_KEY=""
STOPPED_SERIAL=""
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
  command -v ss >/dev/null || die "ss nicht gefunden (Paket iproute2 installieren)."
  command -v setsid >/dev/null || die "setsid nicht gefunden (Paket util-linux installieren)."
  command -v android >/dev/null || [ -x "$HOME/Android/Sdk/emulator/emulator" ] \
    || die "Weder 'android' noch ~/Android/Sdk/emulator/emulator gefunden."
  echo "Docker, adb, npx, curl, ss, setsid und Emulator-Werkzeug sind vorhanden."
}

check_mock_mode() {
  step "Mock-Preise prüfen"
  # Tolerates CRLF line endings, trailing spaces and quotes around the value
  tr -d '\r' < supabase/functions/.env 2>/dev/null \
    | grep -Eq "^PRICES_MOCK=[\"']?true[\"']?[[:space:]]*$" \
    || die "In supabase/functions/.env fehlt 'PRICES_MOCK=true'. Datei aus .env.example kopieren bzw. den Wert setzen."
  echo "PRICES_MOCK=true ist gesetzt."
}

# Prints a value of a config.toml section, e.g. config_value api port -> 54321.
config_value() {
  awk -v sec="[$1]" -v key="$2" '/^\[/ { cur = $0 } cur == sec && $1 == key { print $3; exit }' "$CONFIG_TOML"
}

# Prints the project_id from config.toml (top-level key, determines the container names).
project_id() {
  sed -n 's/^project_id[[:space:]]*=[[:space:]]*"\(.*\)"/\1/p' "$CONFIG_TOML" | head -n1
}

# Succeeds if one of our own containers (supabase_*_<project_id>) publishes the host port.
own_container_holds_port() {
  docker ps --format '{{.Names}} {{.Ports}}' | grep -F ":$1->" \
    | grep -Eq "^supabase_.*_$(project_id) "
}

# mailpit is only skipped while e-mail confirmation is off (the demo needs no mails then).
supabase_excluded() {
  if [ "$(config_value auth.email enable_confirmations)" = "true" ]; then
    echo "$SUPABASE_EXCLUDED"
  else
    echo "mailpit,$SUPABASE_EXCLUDED"
  fi
}

port_busy() { [ -n "$(ss -H -ltn "sport = :$1")" ]; }

# Names whatever holds the port: a host process (ss) and/or a Docker container publishing it.
port_holder() {
  local port="$1" proc container holder=()
  proc="$(ss -H -ltnp "sport = :$port" | sed -n 's/.*users:(("\([^"]*\)",pid=\([0-9]*\).*/\1 (PID \2)/p' | head -n1 || true)"
  container="$(docker ps --format '{{.Names}} {{.Ports}}' | grep -F ":$port->" | cut -d' ' -f1 | head -n1 || true)"
  [ -z "$proc" ] || holder+=("Prozess $proc")
  [ -z "$container" ] || holder+=("Docker-Container $container")
  [ "${#holder[@]}" -gt 0 ] || holder+=("unbekannt (ggf. Prozess eines anderen Benutzers)")
  echo "${holder[*]}"
}

# Waits until the port is free (Docker may still be releasing it after a stop), else dies.
wait_port_free() {
  local port="$1" waited=0
  while port_busy "$port"; do
    if [ "$waited" -ge "$PORT_WAIT_TIMEOUT_S" ]; then
      die "Port $port ist belegt: $(port_holder "$port"). Bitte beenden und erneut starten."
    fi
    [ "$waited" -gt 0 ] && [ $((waited % PORT_WAIT_STEP_S)) -eq 0 ] \
      && echo "Port $port ist belegt, warte ... (${waited} s)"
    sleep 1
    waited=$((waited + 1))
  done
}

# A port held by our own container means a half-running stack: `supabase start` completes it.
check_supabase_ports() {
  local section port partial=""
  for section in "${PORT_SECTIONS[@]}"; do
    port="$(config_value "$section" port)"
    [ -n "$port" ] || die "Port für [$section] nicht in $CONFIG_TOML gefunden."
    if port_busy "$port" && own_container_holds_port "$port"; then
      partial="yes"
      continue
    fi
    wait_port_free "$port"
  done
  [ -z "$partial" ] || echo "Supabase läuft teilweise, wird fortgesetzt."
}

# Last log lines for the error message; only lines that may carry secrets are removed.
print_log_tail() {
  echo "Letzte Zeilen der Ausgabe:" >&2
  tail -n "$LOG_TAIL_LINES" "$1" | grep -viE "$SECRET_LINE_PATTERN" >&2 || true
}

start_supabase() {
  step "Supabase prüfen"
  if npx supabase status >/dev/null 2>&1; then
    echo "Supabase läuft bereits."
    return
  fi
  check_supabase_ports
  # Output goes to a file: it contains local keys that should not appear on a shared screen
  local log
  log="$(mktemp /tmp/tankwart-supabase-start.XXXXXX.log)"
  echo "Supabase wird gestartet (Ausgabe in $log) ..."
  if ! npx supabase start -x "$(supabase_excluded)" >"$log" 2>&1; then
    print_log_tail "$log"
    die "supabase start ist fehlgeschlagen. Siehe $log"
  fi
}

maybe_reset_db() {
  step "Datenbank"
  local answer=""
  read -r -p "Datenbank zurücksetzen (alle lokalen Daten außer Seed)? [j/N] " answer || true
  if [[ "$answer" == "j" || "$answer" == "J" ]]; then
    npx supabase db reset
  else
    echo "Datenbank bleibt unverändert."
  fi
}

# Local anon key from the running stack; never printed.
load_anon_key() {
  ANON_KEY="$(npx supabase status -o env 2>/dev/null | sed -n 's/^ANON_KEY="\(.*\)"$/\1/p')"
  [ -n "$ANON_KEY" ] || die "Anon-Key nicht lesbar (npx supabase status -o env)."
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

# Starts `functions serve` in its own process group (so stop can kill all children).
start_functions_serve() {
  local log waited=0
  log="$(mktemp /tmp/tankwart-functions.XXXXXX.log)"
  echo "Edge Functions werden gestartet (Ausgabe in $log) ..."
  stop_functions_serve
  mkdir -p "$APK_DIR"
  setsid npx supabase functions serve >"$log" 2>&1 </dev/null &
  echo "$!" >"$FUNCTIONS_PID_FILE"
  until functions_served; do
    if [ "$waited" -ge "$FUNCTIONS_WAIT_TIMEOUT_S" ]; then
      stop_functions_serve
      die "Edge Functions antworten nicht nach ${FUNCTIONS_WAIT_TIMEOUT_S} s. Siehe $log"
    fi
    sleep "$POLL_INTERVAL_S"
    waited=$((waited + POLL_INTERVAL_S))
    if [ $((waited % WAIT_STEP_S)) -eq 0 ]; then echo "warte auf Edge Functions ... (${waited} s)"; fi
  done
  FUNCTIONS_NOTE="vom Skript gestartet (PID $(cat "$FUNCTIONS_PID_FILE"), Log $log)"
}

check_functions() {
  step "Edge Functions prüfen"
  load_anon_key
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
    sleep "$POLL_INTERVAL_S"
    waited=$((waited + POLL_INTERVAL_S))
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

# Starts the app; retried because a device that just booted may be "offline" for a few seconds.
launch_app() {
  local attempt
  for ((attempt = 1; attempt <= LAUNCH_ATTEMPTS; attempt++)); do
    adb -s "$SERIAL" wait-for-device
    if adb -s "$SERIAL" shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; then
      return
    fi
    sleep "$LAUNCH_RETRY_DELAY_S"
  done
  die "App konnte nicht gestartet werden (Gerät nach $LAUNCH_ATTEMPTS Versuchen nicht bereit)."
}

# Always reinstalls: a cold boot may restore an old snapshot build.
install_and_launch() {
  step "App installieren und starten"
  adb -s "$SERIAL" install -r "$APK"
  # Always start logged out: a stored session may be invalid (e.g. after a DB reset).
  # pm clear also revokes permissions, so the grants below must come after it.
  adb -s "$SERIAL" shell pm clear "$APP_ID" >/dev/null
  echo "App-Daten gelöscht, bitte neu anmelden."
  # Comfort steps: a failure here must not abort the demo preparation
  adb -s "$SERIAL" shell cmd connectivity airplane-mode disable || true
  adb -s "$SERIAL" shell svc wifi enable || true
  adb -s "$SERIAL" shell svc data enable || true
  adb -s "$SERIAL" shell pm grant "$APP_ID" android.permission.ACCESS_FINE_LOCATION || true
  adb -s "$SERIAL" shell pm grant "$APP_ID" android.permission.ACCESS_COARSE_LOCATION || true
  adb -s "$SERIAL" emu geo fix "$GEO_LON" "$GEO_LAT" >/dev/null || true
  # A leftover UiAutomation session of the android CLI blocks other drivers (harmless to stop)
  adb -s "$SERIAL" shell am force-stop com.android.cli.interact.instrumentation || true
  launch_app
}

# Reads seed user A's login from the comment in supabase/seed/users.sql (single source of truth).
print_seed_login() {
  local email="" password=""
  read -r email password < <(sed -n -E \
    's|^--[[:space:]]+(nutzer-a@[^[:space:]]+)[[:space:]]+/[[:space:]]+([^[:space:]]+).*|\1 \2|p' \
    supabase/seed/users.sql | head -n 1) || true
  if [ -n "$email" ] && [ -n "$password" ]; then
    echo "E-Mail:          $email"
    echo "Passwort:        $password"
  else
    echo "Login: Seed-Nutzer A (Zugangsdaten in supabase/seed/users.sql)"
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

# True if the PID is a group leader whose command line mentions supabase (i.e. our own start).
is_our_functions_process() {
  local pid="$1"
  [ -r "/proc/$pid/cmdline" ] || return 1
  tr '\0' ' ' <"/proc/$pid/cmdline" | grep -q supabase || return 1
  [ "$(ps -o pgid= -p "$pid" | tr -d ' ')" = "$pid" ]
}

stop_functions_serve() {
  local pid=""
  [ -f "$FUNCTIONS_PID_FILE" ] && pid="$(cat "$FUNCTIONS_PID_FILE")"
  if [ -z "$pid" ]; then
    echo "Kein vom Skript gestartetes functions serve aktiv."
  elif is_our_functions_process "$pid"; then
    kill -- "-$pid" || true
    echo "functions serve gestoppt (PID $pid)."
  else
    echo "PID-Datei veraltet (Prozess $pid nicht mehr unser functions serve), nur Datei entfernt."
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
  if { command -v android >/dev/null && android emulator stop "$AVD_NAME"; } \
    || adb -s "$serial" emu kill; then
    STOPPED_SERIAL="$serial"
    echo "Emulator $AVD_NAME gestoppt."
  else
    echo "Emulator $AVD_NAME konnte nicht gestoppt werden."
  fi
}

# Stops the adb server only if no device other than the stopped emulator is listed.
stop_adb_server() {
  local others
  others="$(adb devices | awk -v own="$STOPPED_SERIAL" 'NR > 1 && NF > 0 && $1 != own')"
  if [ -n "$others" ]; then
    echo "adb-Server läuft weiter (weitere Geräte angeschlossen)."
  else
    adb kill-server || true
    echo "adb-Server gestoppt."
  fi
}

stop_all() {
  step "Alles stoppen"
  stop_functions_serve
  stop_emulator
  npx supabase stop || true
  echo "Supabase gestoppt (Daten bleiben erhalten)."
  stop_adb_server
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
