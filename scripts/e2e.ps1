# Windows counterpart of scripts/e2e.sh. If e2e.sh changes, update e2e.ps1 as well.
# Builds the E2E release build and runs Maestro flows on the emulator "tankwart-e2e" (see e2e/README.md).
# Usage: scripts\e2e.ps1 [-NoBuild] [flow ...]
#        flow = number ("02") or file name, also shortened ("04-stats", "04-stats.yaml"); without flows all run.
#        -NoBuild installs the existing APK instead of building one.
# If script execution is blocked: powershell -ExecutionPolicy Bypass -File scripts\e2e.ps1
# Targets Windows PowerShell 5.1 (no ??, &&, ?:). Keep this file UTF-8 with BOM, or 5.1 misreads umlauts.
param([switch]$NoBuild, [Parameter(ValueFromRemainingArguments = $true)][string[]]$FlowArgs = @())

$ErrorActionPreference = 'Stop'

$AvdName = "tankwart-e2e"
$AvdHome = $env:ANDROID_AVD_HOME
if (-not $AvdHome) { $AvdHome = Join-Path $HOME ".android\avd" }
$AvdConfig = Join-Path $AvdHome "$AvdName.avd\config.ini"
$Apk = "android\app\build\outputs\apk\release\app-release.apk"
$FlowDir = "e2e"
$FunctionsProbeUrl = "http://127.0.0.1:54321/functions/v1/prices"
$ExpectedSupabaseUrl = "http://10.0.2.2:54321"
# logflare and vector (analytics) are not needed for the flows
$SupabaseExcluded = "logflare,vector"
# Stuttgart, as "lon lat" (the order `emu geo fix` expects)
$GeoLon = "9.18"
$GeoLat = "48.78"
$WaitTimeoutS = 180
$FunctionsWaitTimeoutS = 60
$WaitStepS = 10
$PollIntervalS = 2
$HttpTimeoutS = 5
$LogTailLines = 8
# Lines that may carry keys, tokens or connection strings; hidden in the error output
$SecretLinePattern = 'sb_secret|sb_publishable|eyJ|service_role|postgresql://'
$SdkDir = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$EmulatorExe = Join-Path $SdkDir "emulator\emulator.exe"

$script:Adb = ""
$script:Npx = ""
$script:EmuLog = ""
$script:AnonKey = ""
$script:Serial = ""
$script:Flows = @()
$script:Results = @()
$script:KeyboardTouched = $false
$script:FunctionsProcess = $null
$script:FunctionsLog = ""
$script:NativeExit = 0

Set-Location (Split-Path $PSScriptRoot -Parent)
$maestroBin = Join-Path $HOME ".maestro\bin"
if (Test-Path $maestroBin) { $env:PATH = "$maestroBin;$env:PATH" }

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

# Soft keyboard on (hw.keyboard=no) is only wanted during the run; the emulator reads it at start.
# Replaces just the value (or appends the line), so the file keeps its line endings.
function Set-Keyboard([string]$Value) {
    $script:KeyboardTouched = $true
    $text = [IO.File]::ReadAllText($AvdConfig)
    if ($text -match '(?m)^hw\.keyboard=') {
        $text = $text -replace '(?m)^hw\.keyboard=[^\r\n]*', "hw.keyboard=$Value"
    } else {
        # The AVD config may lack the line; add it (after a line break if the file does not end with one)
        if ($text.Length -gt 0 -and -not $text.EndsWith("`n")) { $text += [Environment]::NewLine }
        $text += "hw.keyboard=$Value" + [Environment]::NewLine
    }
    [IO.File]::WriteAllText($AvdConfig, $text, (New-Object Text.UTF8Encoding($false)))
}

# True if the env file has the line KEY=value; tolerates trailing spaces and quotes around the value.
function Test-EnvLine([string]$File, [string]$Key, [string]$Value) {
    $pattern = "^$Key=[`"']?$([regex]::Escape($Value))[`"']?\s*$"
    return @(Get-Content $File) -cmatch $pattern
}

function Test-Prerequisites {
    Step "Voraussetzungen prüfen"
    if (-not (Test-Native "docker" @("info"))) {
        Die "Docker läuft nicht. Bitte Docker starten und das Skript erneut ausführen."
    }
    $script:Adb = Find-Adb
    if (-not $script:Adb) { Die "adb nicht gefunden (Android SDK platform-tools im PATH?)." }
    if (-not (Get-Command maestro -ErrorAction SilentlyContinue)) { Die "maestro nicht gefunden (~\.maestro\bin im PATH?)." }
    $npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
    if (-not $npx) { Die "npx nicht gefunden (Node.js installieren)." }
    $script:Npx = $npx.Source
    if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) { Die "curl nicht gefunden (curl installieren)." }
    if (-not (Get-Command android -ErrorAction SilentlyContinue) -and -not (Test-Path $EmulatorExe)) {
        Die "Weder 'android' noch $EmulatorExe gefunden."
    }
    if (-not (Test-Path $AvdConfig)) { Die "AVD-Konfiguration $AvdConfig fehlt (AVD $AvdName angelegt?)." }
    if (-not (Test-Path ".env")) { Die ".env fehlt (aus .env.example kopieren)." }
    if (-not (Test-Path "supabase/functions/.env")) { Die "supabase/functions/.env fehlt (aus .env.example kopieren)." }
    if (-not (Test-EnvLine "supabase/functions/.env" "PRICES_MOCK" "true")) { Die "In supabase/functions/.env fehlt 'PRICES_MOCK=true'." }
    if (-not $NoBuild) {
        # The URL is baked into the bundle at build time
        if (-not (Test-EnvLine ".env" "EXPO_PUBLIC_SUPABASE_URL" $ExpectedSupabaseUrl)) {
            Die "In .env muss EXPO_PUBLIC_SUPABASE_URL=$ExpectedSupabaseUrl stehen (Emulator-Adresse des lokalen Supabase)."
        }
    } elseif (-not (Test-Path $Apk)) {
        Die "Keine APK unter $Apk. Ohne -NoBuild wird sie gebaut."
    }
    Write-Host "Docker, adb, maestro, npx, curl, .env und PRICES_MOCK=true sind in Ordnung."
}

# Turns "02", "2", "04-stats" or "04-stats.yaml" into a flow path; dies unless exactly one flow matches.
function Resolve-Flow([string]$Arg) {
    $name = $Arg -replace '\.yaml$', ''
    $name = $name -replace '^e2e[\\/]', ''
    if ($name -match '^\d+$') { $name = "{0:00}-" -f [int]$name }
    $match = @(Get-ChildItem -Path $FlowDir -Filter "$name*.yaml" -File -ErrorAction SilentlyContinue)
    if ($match.Count -ne 1) { Die "Flow '$Arg' nicht eindeutig gefunden (erwartet: $FlowDir\NN-name.yaml)." }
    return $match[0].FullName
}

function Resolve-Flows {
    if ($FlowArgs.Count -eq 0) {
        # -Filter has no character classes, so the NN-name.yaml pattern is matched with -match
        $script:Flows = @(Get-ChildItem $FlowDir -File | Where-Object { $_.Name -match '^\d\d-.*\.yaml$' } |
            Sort-Object Name | ForEach-Object { $_.FullName })
        if ($script:Flows.Count -eq 0) { Die "Keine Flows in $FlowDir gefunden (erwartet: $FlowDir\NN-name.yaml)." }
    } else {
        $script:Flows = @($FlowArgs | ForEach-Object { Resolve-Flow $_ })
    }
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

# True only if the prices handler itself answers. With the anon key (valid JWT, no user)
# it replies 401 {"error":"unauthorized"}; gateway errors and "Function not found" differ.
function Test-FunctionsServed {
    $body = Invoke-Native "curl.exe" @("-s", "--max-time", "$HttpTimeoutS", "-X", "POST", "-H", "Content-Type: application/json",
        "-H", "apikey: $($script:AnonKey)", "-H", "Authorization: Bearer $($script:AnonKey)", "-d", "{}",
        $FunctionsProbeUrl)
    return ($body -join "") -like '*"error":"unauthorized"*'
}

# Runs the check block until it returns true. Dies after TimeoutS with the hint, prints progress every WaitStepS.
function Wait-Until([string]$Label, [int]$TimeoutS, [string]$Hint, [scriptblock]$Check) {
    $waited = 0
    while (-not (& $Check)) {
        if ($waited -ge $TimeoutS) { Die "$Label nicht bereit nach $TimeoutS s. $Hint" }
        Start-Sleep -Seconds $PollIntervalS
        $waited += $PollIntervalS
        if (($waited % $WaitStepS) -eq 0) { Write-Host "warte auf $Label ... ($waited s)" }
    }
}

function Start-Supabase {
    Step "Supabase prüfen"
    if (Test-Native $script:Npx @("supabase", "status")) {
        Write-Host "Supabase läuft bereits."
    } else {
        # Output goes to a file: it contains local keys that should not appear on a shared screen
        $log = New-LogPath "supabase-start"
        Write-Host "Supabase wird gestartet (Ausgabe in $log) ..."
        $process = Start-Process -FilePath $script:Npx -ArgumentList @("supabase", "start", "-x", $SupabaseExcluded) -PassThru `
            -WindowStyle Hidden -RedirectStandardOutput $log -RedirectStandardError "$log.err"
        $null = $process.Handle  # keeps the handle so ExitCode is readable after exit
        $process.WaitForExit()
        Merge-ErrLog $log
        if ($process.ExitCode -ne 0) {
            Write-LogTail $log
            Die "supabase start ist fehlgeschlagen. Siehe $log"
        }
    }
    foreach ($line in Invoke-Native $script:Npx @("supabase", "status", "-o", "env")) {
        if ($line -match '^ANON_KEY="(.*)"$') { $script:AnonKey = $Matches[1] }
    }
    if (-not $script:AnonKey) { Die "Anon-Key nicht lesbar (npx supabase status -o env)." }
    Start-Functions
}

# `supabase status` also succeeds without a running edge runtime (container missing or stopped),
# so the function is probed. If it does not answer, it is served from here and stopped on exit.
function Start-Functions {
    if (-not (Test-FunctionsServed)) {
        $script:FunctionsLog = New-LogPath "functions"
        Write-Host "Edge Function antwortet nicht, 'supabase functions serve' wird gestartet (Log: $($script:FunctionsLog)) ..."
        $script:FunctionsProcess = Start-Process -FilePath $script:Npx -ArgumentList @("supabase", "functions", "serve") -PassThru `
            -WindowStyle Hidden -RedirectStandardOutput $script:FunctionsLog -RedirectStandardError "$($script:FunctionsLog).err"
    }
    $hint = if ($script:FunctionsLog) { "Log: $($script:FunctionsLog)" } else { "" }
    Wait-Until "Edge Function" $FunctionsWaitTimeoutS $hint { Test-FunctionsServed }
}

# Stops the `functions serve` started by this script, including its child processes.
function Stop-Functions {
    if ($script:FunctionsProcess -and -not $script:FunctionsProcess.HasExited) {
        $null = Invoke-Native "taskkill" @("/T", "/F", "/PID", "$($script:FunctionsProcess.Id)")
    }
}

function Build-App {
    Step "E2E-Release-Build"
    $env:E2E = "1"
    try {
        $code = Invoke-NativeShown $script:Npx @("expo", "prebuild", "-p", "android", "--clean", "--no-install")
        if ($code -ne 0) { Die "expo prebuild ist fehlgeschlagen." }
        Push-Location "android"
        try { $code = Invoke-NativeShown ".\gradlew.bat" @("assembleRelease") } finally { Pop-Location }
        if ($code -ne 0) { Die "gradlew assembleRelease ist fehlgeschlagen." }
    } finally {
        Remove-Item Env:E2E -ErrorAction SilentlyContinue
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

function Stop-Emulator {
    $stopped = $false
    try { $stopped = Invoke-AndroidEmulator "stop" } catch { $stopped = $false }
    if (-not $stopped) { $null = Invoke-Adb @("emu", "kill") }
    Wait-Until "Emulator-Ende" $WaitTimeoutS "Emulator manuell beenden." { -not (Find-Serial) }
    $script:Serial = ""
}

function Test-SerialFound {
    $script:Serial = Find-Serial
    return [bool]$script:Serial
}

function Test-BootCompleted {
    return ((Invoke-Adb @("shell", "getprop", "sys.boot_completed")) -join "").Trim() -eq "1"
}

# The built-in hardware keyboard (qwerty2) only exists while the emulator runs with hw.keyboard=yes.
function Test-HardwareKeyboard {
    return ((Invoke-Adb @("shell", "dumpsys", "input")) -join "`n") -like '*qwerty2*'
}

function Get-EmulatorLogHint {
    if (-not $script:EmuLog) { return "" }
    return "Emulator-Log: $($script:EmuLog), Fehlerausgabe: $($script:EmuLog).err"
}

function Confirm-Emulator {
    Step "Emulator $AvdName (Bildschirmtastatur an)"
    Set-Keyboard "no"
    # An emulator that is still booting is awaited first: dumpsys input only tells once it is up
    if (Test-SerialFound) {
        Wait-Until "Emulator-Boot" $WaitTimeoutS "" { Test-BootCompleted }
        if (Test-HardwareKeyboard) {
            Write-Host "Emulator $($script:Serial) läuft mit Hardware-Tastatur, wird neu gestartet ..."
            Stop-Emulator
        }
    }
    if (-not $script:Serial) {
        Write-Host "Emulator wird gestartet ..."
        Start-Emulator
        Wait-Until "Emulator" $WaitTimeoutS (Get-EmulatorLogHint) { Test-SerialFound }
    }
    Wait-Until "Emulator-Boot" $WaitTimeoutS (Get-EmulatorLogHint) { Test-BootCompleted }
    if (Test-HardwareKeyboard) {
        Die "Emulator $($script:Serial) hat noch die Hardware-Tastatur (Snapshot?). Mit 'android emulator stop $AvdName' beenden und erneut starten."
    }
    Write-Host "Emulator bereit: $($script:Serial)"
}

# Always reinstalls: a cold boot may restore an old snapshot build.
function Install-App {
    Step "App installieren"
    if ((Invoke-NativeShown $script:Adb @("-s", $script:Serial, "install", "-r", $Apk)) -ne 0) {
        Die "adb install ist fehlgeschlagen (Grund siehe oben)."
    }
    # A leftover UiAutomation session of the android CLI keeps the Maestro driver from starting
    $null = Invoke-Adb @("shell", "am", "force-stop", "com.android.cli.interact.instrumentation")
    $null = Invoke-Adb @("emu", "geo", "fix", $GeoLon, $GeoLat)
}

# Runs every flow, collects the results in $script:Results and returns $true if all passed.
function Invoke-Flows {
    $allPassed = $true
    foreach ($flow in $script:Flows) {
        $name = Split-Path $flow -Leaf
        Step "Flow $name"
        $watch = [Diagnostics.Stopwatch]::StartNew()
        $code = Invoke-NativeShown "maestro" @("--device", $script:Serial, "test", $flow)
        $result = "bestanden"
        if ($code -ne 0) { $result = "FEHLGESCHLAGEN"; $allPassed = $false }
        $script:Results += [pscustomobject]@{ Name = $name; Result = $result; Seconds = [int]$watch.Elapsed.TotalSeconds }
    }
    return $allPassed
}

function Write-Summary {
    Step "Ergebnis"
    Write-Host ("{0,-45} {1,-16} {2}" -f "Flow", "Ergebnis", "Dauer")
    foreach ($row in $script:Results) {
        Write-Host ("{0,-45} {1,-16} {2} s" -f $row.Name, $row.Result, $row.Seconds)
    }
}

$exitCode = 1
try {
    Resolve-Flows
    Test-Prerequisites
    Start-Supabase
    # Before the build, so that a failing keyboard check does not show up only after minutes of Gradle
    Confirm-Emulator
    if (-not $NoBuild) { Build-App }
    Install-App
    $passed = Invoke-Flows
    Write-Summary
    if ($passed) { $exitCode = 0 }
} finally {
    # Runs on every exit, also after Ctrl-C or an error: the AVD config must end with hw.keyboard=yes.
    if ($script:KeyboardTouched) { Set-Keyboard "yes" }
    Stop-Functions
}
exit $exitCode
