# Windows counterpart of scripts/demo.sh. If demo.sh changes, update demo.ps1 as well.
# Prepares the course demo: local Supabase, emulator "tankwart-e2e", demo APK, location, app start.
# Usage: scripts\demo.ps1 [path\to\app.apk]   (default: newest app-release-*.apk in $HOME\tankwart-demo)
#        scripts\demo.ps1 stop                (stops functions serve, emulator, Supabase and the adb server)
# If script execution is blocked: powershell -ExecutionPolicy Bypass -File scripts\demo.ps1
# Targets Windows PowerShell 5.1 (no ??, &&, ?:). Keep this file UTF-8 with BOM, or 5.1 misreads umlauts.
param([Parameter(Position = 0)][string]$Target = "")

$ErrorActionPreference = 'Stop'

$AvdName = "tankwart-e2e"
$AppId = "de.dhbw.tankwart"
$ApkDir = Join-Path $HOME "tankwart-demo"
$StudioUrl = "http://127.0.0.1:54323"
$FunctionsProbeUrl = "http://127.0.0.1:54321/functions/v1/prices"
$FunctionsPidFile = Join-Path $ApkDir "functions-serve.pid"
$FunctionsWaitTimeoutS = 60
$WaitTimeoutS = 180
$WaitStepS = 10
$PortWaitTimeoutS = 15
$PortWaitStepS = 5
# Right after a cold boot adb may report "device offline" for a moment; the app start is retried
$LaunchAttempts = 5
$LaunchRetryDelayS = 3
$PollIntervalS = 2
$HttpTimeoutS = 5
$ConfigToml = "supabase/config.toml"
# config.toml sections whose host port must be free before `supabase start`
$PortSections = @("api", "db", "studio")
# Not needed for the demo: logflare and vector (analytics). mailpit is added if e-mail confirmation is off.
$SupabaseExcluded = "logflare,vector"
$LogTailLines = 8
# Lines that may carry keys, tokens or connection strings; hidden in the error output
$SecretLinePattern = 'sb_secret|sb_publishable|eyJ|service_role|postgresql://'
# Stuttgart, as "lon lat" (the order `emu geo fix` expects)
$GeoLon = "9.1829"
$GeoLat = "48.7758"
$SdkDir = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$EmulatorExe = Join-Path $SdkDir "emulator\emulator.exe"

$script:Adb = ""
$script:Npx = ""
$script:EmuLog = ""
$script:AnonKey = ""
$script:Serial = ""
$script:Apk = ""
$script:StoppedSerial = ""
$script:FunctionsNote = ""
$script:NativeExit = 0

Set-Location (Split-Path $PSScriptRoot -Parent)

function Die([string]$Message) {
    [Console]::Error.WriteLine("FEHLER: $Message")
    exit 1
}

function Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message"
}

# Runs a native program and returns its stdout lines; the exit code lands in $script:NativeExit.
# stderr is dropped: with $ErrorActionPreference = 'Stop', Windows PowerShell 5.1 would turn redirected
# stderr into a terminating error. A non-zero exit code never throws, callers check it (like `set -e`).
function Invoke-Native([string]$Exe, [string[]]$Arguments) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { $out = & $Exe @Arguments 2>$null } finally { $ErrorActionPreference = $old }
    $script:NativeExit = $LASTEXITCODE
    return @($out | ForEach-Object { "$_" })
}

# Runs a native program with its output (stdout and stderr) shown, returns the exit code.
# Used where bash relies on `set -e`: the caller decides what a non-zero exit means.
function Invoke-NativeShown([string]$Exe, [string[]]$Arguments) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $Exe @Arguments 2>&1 | ForEach-Object { Write-Host "$_" } } finally { $ErrorActionPreference = $old }
    return $LASTEXITCODE
}

function Test-Native([string]$Exe, [string[]]$Arguments) {
    try { $null = Invoke-Native $Exe $Arguments } catch { return $false }
    return $script:NativeExit -eq 0
}

function Invoke-Adb([string[]]$Arguments) {
    return Invoke-Native $script:Adb (@("-s", $script:Serial) + $Arguments)
}

function Find-Adb {
    $cmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = Join-Path $SdkDir "platform-tools\adb.exe"
    if (Test-Path $fallback) { return $fallback }
    return ""
}

function Test-Prerequisites {
    Step "Voraussetzungen prüfen"
    if (-not (Test-Native "docker" @("info"))) {
        Die "Docker läuft nicht. Bitte Docker starten und das Skript erneut ausführen."
    }
    $script:Adb = Find-Adb
    if (-not $script:Adb) { Die "adb nicht gefunden (Android SDK platform-tools im PATH?)." }
    $npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
    if (-not $npx) { Die "npx nicht gefunden (Node.js installieren)." }
    $script:Npx = $npx.Source
    if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) { Die "curl nicht gefunden (curl installieren)." }
    if (-not (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue)) {
        Die "Get-NetTCPConnection nicht gefunden (Windows PowerShell 5.1 verwenden)."
    }
    if (-not (Get-Command android -ErrorAction SilentlyContinue) -and -not (Test-Path $EmulatorExe)) {
        Die "Weder 'android' noch $EmulatorExe gefunden."
    }
    Write-Host "Docker, adb, npx, curl und Emulator-Werkzeug sind vorhanden."
}

function Test-MockMode {
    Step "Mock-Preise prüfen"
    $envFile = "supabase/functions/.env"
    $lines = @()
    if (Test-Path $envFile) { $lines = @(Get-Content $envFile) }
    # Case-sensitive like the Edge Function (=== "true"); tolerates trailing spaces and quotes
    if (-not ($lines -cmatch "^PRICES_MOCK=[`"']?true[`"']?\s*$")) {
        Die "In supabase/functions/.env fehlt 'PRICES_MOCK=true'. Datei aus .env.example kopieren bzw. den Wert setzen."
    }
    Write-Host "PRICES_MOCK=true ist gesetzt."
}

# Returns a value of a config.toml section, e.g. Get-ConfigValue api port -> 54321.
function Get-ConfigValue([string]$Section, [string]$Key) {
    $current = ""
    foreach ($line in Get-Content $ConfigToml) {
        if ($line -match '^\[') { $current = $line.TrimEnd() }
        elseif ($current -eq "[$Section]" -and $line -match "^\s*$Key\s*=\s*(\S+)") { return $Matches[1] }
    }
    return ""
}

# Returns the project_id from config.toml (top-level key, determines the container names).
function Get-ProjectId {
    foreach ($line in Get-Content $ConfigToml) {
        if ($line -match '^project_id\s*=\s*"([^"]+)"') { return $Matches[1] }
    }
    return ""
}

# True if one of our own containers (supabase_*_<project_id>) publishes the host port.
function Test-OwnContainerHoldsPort([string]$Port) {
    $own = "^supabase_.*_$(Get-ProjectId) "
    $lines = @(Invoke-Native "docker" @("ps", "--format", "{{.Names}} {{.Ports}}"))
    return [bool](@($lines -like "*:$Port->*") -match $own)
}

# mailpit is only skipped while e-mail confirmation is off (the demo needs no mails then).
function Get-SupabaseExcluded {
    if ((Get-ConfigValue "auth.email" "enable_confirmations") -eq "true") { return $SupabaseExcluded }
    return "mailpit,$SupabaseExcluded"
}

function Test-PortBusy([string]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

# Names whatever holds the port: a host process and/or a Docker container publishing it.
function Get-PortHolder([string]$Port) {
    $holder = @()
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) {
        $proc = Get-Process -Id $conn.OwningProcess -ErrorAction SilentlyContinue
        if ($proc) { $holder += "Prozess $($proc.ProcessName) (PID $($proc.Id))" }
    }
    $containers = @(Invoke-Native "docker" @("ps", "--format", "{{.Names}} {{.Ports}}")) -like "*:$Port->*"
    if ($containers) { $holder += "Docker-Container $(($containers[0] -split ' ')[0])" }
    if ($holder.Count -eq 0) { $holder += "unbekannt (ggf. Prozess eines anderen Benutzers)" }
    return $holder -join " "
}

# Waits until the port is free (Docker may still be releasing it after a stop), else dies.
function Wait-PortFree([string]$Port) {
    $waited = 0
    while (Test-PortBusy $Port) {
        if ($waited -ge $PortWaitTimeoutS) {
            Die "Port $Port ist belegt: $(Get-PortHolder $Port). Bitte beenden und erneut starten."
        }
        if ($waited -gt 0 -and ($waited % $PortWaitStepS) -eq 0) {
            Write-Host "Port $Port ist belegt, warte ... ($waited s)"
        }
        Start-Sleep -Seconds 1
        $waited++
    }
}

# A port held by our own container means a half-running stack: `supabase start` completes it.
function Test-SupabasePorts {
    $partial = $false
    foreach ($section in $PortSections) {
        $port = Get-ConfigValue $section "port"
        if (-not $port) { Die "Port für [$section] nicht in $ConfigToml gefunden." }
        if ((Test-PortBusy $port) -and (Test-OwnContainerHoldsPort $port)) {
            $partial = $true
            continue
        }
        Wait-PortFree $port
    }
    if ($partial) { Write-Host "Supabase läuft teilweise, wird fortgesetzt." }
}

# Last log lines for the error message; only lines that may carry secrets are removed.
function Write-LogTail([string]$Log) {
    [Console]::Error.WriteLine("Letzte Zeilen der Ausgabe:")
    Get-Content $Log | Select-Object -Last $LogTailLines | Where-Object { $_ -notmatch $SecretLinePattern } |
        ForEach-Object { [Console]::Error.WriteLine($_) }
}

function New-LogPath([string]$Name) {
    return Join-Path $env:TEMP ("tankwart-{0}-{1}.log" -f $Name, [guid]::NewGuid().ToString("N").Substring(0, 6))
}

# Appends the stderr file of a finished process to its log file (PowerShell cannot share one file).
function Merge-ErrLog([string]$Log) {
    if (-not (Test-Path "$Log.err")) { return }
    Get-Content "$Log.err" | Add-Content $Log
    Remove-Item "$Log.err" -ErrorAction SilentlyContinue
}

# Starts `npx supabase <args>` hidden with stdout and stderr in two files (PowerShell cannot share one).
function Start-SupabaseProcess([string[]]$Arguments, [string]$OutLog, [string]$ErrLog) {
    $process = Start-Process -FilePath $script:Npx -ArgumentList (@("supabase") + $Arguments) -PassThru `
        -WindowStyle Hidden -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog
    $null = $process.Handle  # keeps the handle so ExitCode is readable after exit
    return $process
}

function Start-Supabase {
    Step "Supabase prüfen"
    if (Test-Native $script:Npx @("supabase", "status")) {
        Write-Host "Supabase läuft bereits."
        return
    }
    Test-SupabasePorts
    # Output goes to a file: it contains local keys that should not appear on a shared screen
    $log = New-LogPath "supabase-start"
    Write-Host "Supabase wird gestartet (Ausgabe in $log) ..."
    $process = Start-SupabaseProcess @("start", "-x", (Get-SupabaseExcluded)) $log "$log.err"
    $process.WaitForExit()
    Merge-ErrLog $log
    if ($process.ExitCode -ne 0) {
        Write-LogTail $log
        Die "supabase start ist fehlgeschlagen. Siehe $log"
    }
}

function Reset-DatabaseIfWanted {
    Step "Datenbank"
    $answer = ""
    try { $answer = Read-Host "Datenbank zurücksetzen (alle lokalen Daten außer Seed)? [j/N]" } catch { $answer = "" }
    if ($answer -ceq "j" -or $answer -ceq "J") {
        if ((Invoke-NativeShown $script:Npx @("supabase", "db", "reset")) -ne 0) { Die "supabase db reset ist fehlgeschlagen." }
    } else {
        Write-Host "Datenbank bleibt unverändert."
    }
}

# Local anon key from the running stack; never printed.
function Read-AnonKey {
    $lines = Invoke-Native $script:Npx @("supabase", "status", "-o", "env")
    foreach ($line in $lines) {
        if ($line -match '^ANON_KEY="(.*)"$') { $script:AnonKey = $Matches[1] }
    }
    if (-not $script:AnonKey) { Die "Anon-Key nicht lesbar (npx supabase status -o env)." }
}

# True only if the prices handler itself answers. With the anon key (valid JWT, no user)
# it replies 401 {"error":"unauthorized"}; gateway errors and "Function not found" differ.
function Test-FunctionsServed {
    $body = Invoke-Native "curl.exe" @("-s", "--max-time", "$HttpTimeoutS", "-X", "POST", "-H", "Content-Type: application/json",
        "-H", "apikey: $($script:AnonKey)", "-H", "Authorization: Bearer $($script:AnonKey)", "-d", "{}",
        $FunctionsProbeUrl)
    return ($body -join "") -like '*"error":"unauthorized"*'
}

# Starts `functions serve` hidden in the background; stop kills its whole process tree.
function Start-FunctionsServe {
    $log = New-LogPath "functions"
    Write-Host "Edge Functions werden gestartet (Ausgabe in $log, Fehlerausgabe in $log.err) ..."
    Stop-FunctionsServe
    New-Item -ItemType Directory -Force -Path $ApkDir | Out-Null
    $process = Start-SupabaseProcess @("functions", "serve") $log "$log.err"
    Set-Content -Path $FunctionsPidFile -Value (Get-ProcessStamp $process)
    $waited = 0
    while (-not (Test-FunctionsServed)) {
        if ($waited -ge $FunctionsWaitTimeoutS) {
            Stop-FunctionsServe
            Die "Edge Functions antworten nicht nach $FunctionsWaitTimeoutS s. Siehe $log und $log.err"
        }
        Start-Sleep -Seconds $PollIntervalS
        $waited += $PollIntervalS
        if (($waited % $WaitStepS) -eq 0) { Write-Host "warte auf Edge Functions ... ($waited s)" }
    }
    $script:FunctionsNote = "vom Skript gestartet (PID $($process.Id), Log $log, Fehlerausgabe $log.err)"
}

function Test-Functions {
    Step "Edge Functions prüfen"
    Read-AnonKey
    if (Test-FunctionsServed) {
        $script:FunctionsNote = "liefen bereits"
        Write-Host "Edge Functions laufen bereits."
    } else {
        Start-FunctionsServe
    }
}

# Returns the serial of the running emulator with the given AVD name, or "".
function Find-Serial {
    foreach ($line in Invoke-Native $script:Adb @("devices")) {
        if ($line -match '^(emulator-\d+)\s+device') {
            $serial = $Matches[1]
            $name = Invoke-Native $script:Adb @("-s", $serial, "emu", "avd", "name") | Select-Object -First 1
            if ($name -and $name.Trim() -eq $AvdName) { return $serial }
        }
    }
    return ""
}

# Runs `android emulator <action> <avd>` and returns true on exit code 0. The output goes to files, not
# a pipe: the emulator it spawns would inherit a pipe and keep PowerShell waiting until the emulator exits.
function Invoke-AndroidEmulator([string]$Action) {
    $log = New-LogPath "android-$Action"
    $process = Start-Process -FilePath "android" -ArgumentList @("emulator", $Action, $AvdName) -PassThru `
        -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
    $null = $process.Handle
    $process.WaitForExit()  # not Start-Process -Wait: that also waits for the emulator it spawned
    Merge-ErrLog $log
    if ($process.ExitCode -ne 0) { Write-Host "android emulator $Action ist fehlgeschlagen, siehe $log" }
    return $process.ExitCode -eq 0
}

# Tries the android CLI first (may be blocked by Windows app control), then emulator.exe.
function Start-Emulator {
    try {
        if (Invoke-AndroidEmulator "start") { return }
    } catch { Write-Host "android emulator start nicht verfügbar, nutze emulator.exe." }
    if (-not (Test-Path $EmulatorExe)) { Die "android emulator start ist fehlgeschlagen und $EmulatorExe fehlt." }
    $script:EmuLog = New-LogPath "emulator"
    $null = Start-Process -FilePath $EmulatorExe -ArgumentList @("-avd", $AvdName) -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput $script:EmuLog -RedirectStandardError "$($script:EmuLog).err"
}

# Runs the check block until it returns true. Dies after WaitTimeoutS, prints progress every WaitStepS.
function Wait-Until([scriptblock]$Check) {
    $waited = 0
    while (-not (& $Check)) {
        if ($waited -ge $WaitTimeoutS) {
            $hint = ""
            if ($script:EmuLog) { $hint = " Emulator-Log: $($script:EmuLog), Fehlerausgabe: $($script:EmuLog).err" }
            Die "Emulator nicht bereit nach $WaitTimeoutS s.$hint"
        }
        Start-Sleep -Seconds $PollIntervalS
        $waited += $PollIntervalS
        if (($waited % $WaitStepS) -eq 0) { Write-Host "warte auf Emulator ... ($waited s)" }
    }
}

function Test-SerialFound {
    $script:Serial = Find-Serial
    return [bool]$script:Serial
}

function Test-BootCompleted {
    return ((Invoke-Adb @("shell", "getprop", "sys.boot_completed")) -join "").Trim() -eq "1"
}

function Confirm-Emulator {
    Step "Emulator $AvdName"
    if (-not (Test-SerialFound)) {
        Write-Host "Emulator wird gestartet ..."
        Start-Emulator
        Wait-Until { Test-SerialFound }
    }
    Wait-Until { Test-BootCompleted }
    Write-Host "Emulator bereit: $($script:Serial)"
}

function Select-Apk([string]$Requested) {
    if ($Requested) {
        $script:Apk = $Requested
    } else {
        $newest = Get-ChildItem -Path $ApkDir -Filter "app-release-*.apk" -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        $script:Apk = ""
        if ($newest) { $script:Apk = $newest.FullName }
    }
    if (-not $script:Apk -or -not (Test-Path -PathType Leaf $script:Apk)) {
        Die "Keine APK gefunden. Pfad als Argument übergeben oder app-release-*.apk nach $ApkDir legen."
    }
}

# Starts the app; retried because a device that just booted may be "offline" for a few seconds.
function Start-App {
    for ($attempt = 1; $attempt -le $LaunchAttempts; $attempt++) {
        $null = Invoke-Native $script:Adb @("-s", $script:Serial, "wait-for-device")
        $null = Invoke-Adb @("shell", "monkey", "-p", $AppId, "-c", "android.intent.category.LAUNCHER", "1")
        if ($script:NativeExit -eq 0) { return }
        Start-Sleep -Seconds $LaunchRetryDelayS
    }
    Die "App konnte nicht gestartet werden (Gerät nach $LaunchAttempts Versuchen nicht bereit)."
}

# Always reinstalls: a cold boot may restore an old snapshot build.
function Install-AndLaunch {
    Step "App installieren und starten"
    if ((Invoke-NativeShown $script:Adb @("-s", $script:Serial, "install", "-r", $script:Apk)) -ne 0) {
        Die "adb install ist fehlgeschlagen (Grund siehe oben)."
    }
    # Always start logged out: a stored session may be invalid (e.g. after a DB reset).
    # pm clear also revokes permissions, so the grants below must come after it.
    $null = Invoke-Adb @("shell", "pm", "clear", $AppId)
    if ($script:NativeExit -ne 0) { Die "adb shell pm clear ist fehlgeschlagen." }
    Write-Host "App-Daten gelöscht, bitte neu anmelden."
    # Comfort steps: a failure here must not abort the demo preparation
    $comfortSteps = @(
        @("shell", "cmd", "connectivity", "airplane-mode", "disable"),
        @("shell", "svc", "wifi", "enable"),
        @("shell", "svc", "data", "enable"),
        @("shell", "pm", "grant", $AppId, "android.permission.ACCESS_FINE_LOCATION"),
        @("shell", "pm", "grant", $AppId, "android.permission.ACCESS_COARSE_LOCATION"),
        @("emu", "geo", "fix", $GeoLon, $GeoLat),
        # A leftover UiAutomation session of the android CLI blocks other drivers (harmless to stop)
        @("shell", "am", "force-stop", "com.android.cli.interact.instrumentation")
    )
    foreach ($arguments in $comfortSteps) { $null = Invoke-Adb $arguments }
    Start-App
}

# Reads seed user A's login from the comment in supabase/seed/users.sql (single source of truth).
function Write-SeedLogin {
    foreach ($line in Get-Content "supabase/seed/users.sql") {
        if ($line -match '^--\s+(nutzer-a@\S+)\s+/\s+(\S+)') {
            Write-Host "E-Mail:          $($Matches[1])"
            Write-Host "Passwort:        $($Matches[2])"
            return
        }
    }
    Write-Host "Login: Seed-Nutzer A (Zugangsdaten in supabase/seed/users.sql)"
}

function Write-Summary {
    Step "Fertig"
    Write-Host "Emulator:        $($script:Serial) ($AvdName)"
    Write-Host "APK:             $($script:Apk)"
    Write-Host "Standort:        Stuttgart"
    Write-Host "Supabase Studio: $StudioUrl"
    Write-SeedLogin
    Write-Host "Edge Functions:  $($script:FunctionsNote)"
    Write-Host "Zum Beenden:     .\scripts\demo.ps1 stop"
}

# PID file content: "<pid> <start time as FILETIME>". The start time guards against PID reuse.
function Get-ProcessStamp($Process) {
    try { return "$($Process.Id) $($Process.StartTime.ToFileTimeUtc())" } catch { return "" }
}

# True only for our own `functions serve`: well-formed stamp, same PID and start time, matching command line.
# Anything else (garbage, reused PID, foreign process) counts as stale and is never killed.
function Test-OurFunctionsProcess([string]$Stamp) {
    if ($Stamp -notmatch '^\d+ \d+$') { return $false }
    $processId = 0
    if (-not [int]::TryParse(($Stamp -split ' ')[0], [ref]$processId)) { return $false }
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if (-not $process -or (Get-ProcessStamp $process) -ne $Stamp) { return $false }
    $info = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
    return [bool]$info -and "$($info.CommandLine)" -match 'supabase' -and "$($info.CommandLine)" -match 'functions\s+serve'
}

# Killing the CLI hard (taskkill /F) skips its cleanup, so the edge runtime container of
# `functions serve` stays behind. Remove it; the next start recreates it.
function Remove-EdgeRuntimeContainer {
    $projectId = Get-ProjectId
    if (-not $projectId -or -not (Get-Command docker -ErrorAction SilentlyContinue)) { return }
    $name = "supabase_edge_runtime_$projectId"
    if (@(Invoke-Native "docker" @("ps", "-a", "--format", "{{.Names}}")) -contains $name) {
        $null = Invoke-Native "docker" @("rm", "-f", $name)
        Write-Host "Edge-Runtime-Container $name entfernt."
    }
}

function Stop-FunctionsServe {
    if (-not (Test-Path $FunctionsPidFile)) {
        Write-Host "Kein vom Skript gestartetes functions serve aktiv."
        return
    }
    $stamp = ((Get-Content $FunctionsPidFile -ErrorAction SilentlyContinue | Select-Object -First 1) | Out-String).Trim()
    if (Test-OurFunctionsProcess $stamp) {
        $procId = ($stamp -split ' ')[0]
        $null = Invoke-Native "taskkill" @("/PID", $procId, "/T", "/F")
        Write-Host "functions serve gestoppt (PID $procId)."
        Remove-EdgeRuntimeContainer
    } else {
        Write-Host "PID-Datei veraltet (Eintrag ungültig oder Prozess nicht mehr unser functions serve), nur Datei entfernt."
    }
    Remove-Item $FunctionsPidFile -ErrorAction SilentlyContinue
}

function Stop-Emulator {
    $serial = Find-Serial
    if (-not $serial) {
        Write-Host "Emulator $AvdName läuft nicht."
        return
    }
    $stopped = $false
    try { $stopped = Invoke-AndroidEmulator "stop" } catch { $stopped = $false }
    if (-not $stopped) { $stopped = Test-Native $script:Adb @("-s", $serial, "emu", "kill") }
    if ($stopped) {
        $script:StoppedSerial = $serial
        Write-Host "Emulator $AvdName gestoppt."
    } else {
        Write-Host "Emulator $AvdName konnte nicht gestoppt werden."
    }
}

# Stops the adb server only if no device other than the stopped emulator is listed.
function Stop-AdbServer {
    $others = @(Invoke-Native $script:Adb @("devices") | Select-Object -Skip 1 |
        Where-Object { $_.Trim() -and ($_ -split '\s+')[0] -ne $script:StoppedSerial })
    if ($others.Count -gt 0) {
        Write-Host "adb-Server läuft weiter (weitere Geräte angeschlossen)."
    } else {
        $null = Invoke-Native $script:Adb @("kill-server")
        Write-Host "adb-Server gestoppt."
    }
}

function Stop-Supabase {
    if (-not $script:Npx) {
        Write-Host "npx nicht gefunden, Supabase wird nicht gestoppt."
        return
    }
    $null = Invoke-NativeShown $script:Npx @("supabase", "stop")
    Write-Host "Supabase gestoppt (Daten bleiben erhalten)."
}

# Stops everything it can; a missing tool only skips its own steps.
function Stop-All {
    Step "Alles stoppen"
    $script:Adb = Find-Adb
    $npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
    if ($npx) { $script:Npx = $npx.Source }
    Stop-FunctionsServe
    if ($script:Adb) {
        Stop-Emulator
    } else {
        Write-Host "adb nicht gefunden, Emulator und adb-Server werden übersprungen."
    }
    Stop-Supabase
    if ($script:Adb) { Stop-AdbServer }
    Write-Host "Alles gestoppt."
}

function Start-Demo([string]$ApkArgument) {
    Test-Prerequisites
    Test-MockMode
    Start-Supabase
    Reset-DatabaseIfWanted
    Test-Functions
    Confirm-Emulator
    Select-Apk $ApkArgument
    Install-AndLaunch
    Write-Summary
}

if ($Target -eq "stop") { Stop-All } else { Start-Demo $Target }
