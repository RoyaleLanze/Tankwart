# E2E-Tests (Maestro)

Die Flows prüfen die App als Release-Build auf dem Emulator `tankwart-e2e` gegen das lokale Supabase. Jeder Flow legt ein neues Konto `e2e-<Zeitstempel>@tankwart.local` an (`common/register.yaml`), die Seed-Daten bleiben unberührt und die Flows lassen sich beliebig oft wiederholen.

| Flow | Ablauf (`docs/requirements.md`) |
|---|---|
| `01-register.yaml` | 1. Registrieren |
| `02-refueling-suggested-station.yaml` | 2. Betankung mit vorgeschlagener Tankstelle |
| `03-invalid-input.yaml` | 3. Ungültige Eingabe am Feld abgelehnt |
| `04-stats.yaml` | 4. Statistik ansehen |
| `05-station-search.yaml` | 5. Tankstellensuche bis „Hier tanken“ |
| `06-draft-survives-restart.yaml` | 6. Entwurf übersteht einen Neustart |
| `07-location-denied.yaml` | 7. Verweigerte Standortfreigabe |

## Voraussetzungen

- Maestro (`~/.maestro/bin` im `PATH`), Android-SDK, Docker
- `.env` mit `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321` und dem lokalen Key (siehe `.env.example`)
- `supabase/functions/.env` mit `PRICES_MOCK=true` (Mock-Tankstellen statt Tankerkönig, kein Key nötig)

## Ablauf

### Mit Skript

```bash
scripts/e2e.sh                  # bauen und alle Flows
scripts/e2e.sh 02 06            # nur diese Flows (Nummer oder Dateiname, auch gekürzt: 04-stats)
scripts/e2e.sh --no-build 07    # vorhandene APK installieren statt bauen
```

`e2e.sh` läuft unter Linux und WSL (braucht `setsid` und GNU `sed`), unter Windows gibt es `scripts\e2e.ps1 [-NoBuild] [Flows]`. Das Skript prüft Docker, adb, Maestro, `setsid`, `.env` und `PRICES_MOCK=true`, startet Supabase und, falls die Edge Function nicht antwortet, `supabase functions serve` (wird am Ende wieder beendet), startet `tankwart-e2e` (Serial per AVD-Name) und prüft die Tastatur, baut den E2E-Release-Build, installiert die APK, beendet den Layout-Treiber, setzt den Standort und führt die Flows aus. Am Ende steht eine Übersicht mit Ergebnis und Dauer pro Flow, der Exit-Code ist bei einem Fehler ungleich 0.

Für den Lauf setzt es `hw.keyboard=no` in der AVD-Konfiguration (Bildschirmtastatur, ein laufender Emulator mit Hardware-Tastatur wird dafür neu gestartet) und danach immer wieder `yes`, auch bei Abbruch mit Strg+C. Ein im Skript gestarteter Emulator läuft danach weiter.

### Von Hand

Alle Befehle im Repo-Root.

```bash
# 1. Supabase starten (liest supabase/functions/.env, die Edge Function läuft im Mock-Modus)
#    Metro darf nicht laufen. Falls die Function nicht antwortet: npx supabase functions serve
npx supabase start

# 2. Release-Build mit erlaubtem Klartext-HTTP bauen (Details: README, Abschnitt E2E-Build)
E2E=1 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)

# 3. Emulator starten, Serial ermitteln und die APK installieren
android emulator start tankwart-e2e
adb devices                      # z. B. emulator-5554
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk

# 4. Flows laufen lassen (ein Flow oder alle)
maestro --device <serial> test e2e/04-stats.yaml
maestro --device <serial> test e2e/
```

Nach jedem Kaltstart des Emulators stellt ein Snapshot einen alten Build her, dann die APK neu installieren. Der Build bringt die Supabase-URL beim Bundle-Bau mit, ein geänderter Flow braucht dagegen keinen neuen Build.

## Demo vorbereiten

`scripts/demo.sh [apk]` richtet alles für eine Vorführung ein: prüft Docker, adb und `PRICES_MOCK=true`, startet Supabase und den Emulator `tankwart-e2e` (Serial per AVD-Name), fragt vor einem `db reset` nach (Standard: nein), installiert die APK (Standard: neueste `app-release-*.apk` in `~/tankwart-demo/`), setzt den Standort auf Stuttgart und startet die App. Zugangsdaten des Seed-Nutzers stehen in `supabase/seed/users.sql`.

Unter Windows macht `scripts\demo.ps1 [apk]` dasselbe (Windows PowerShell 5.1 genügt, APK-Ordner `$HOME\tankwart-demo`), Aufruf aus dem Repo-Ordner mit `.\scripts\demo.ps1`, Beenden mit `.\scripts\demo.ps1 stop`. Blockiert die Ausführungsrichtlinie das Skript, hilft `powershell -ExecutionPolicy Bypass -File scripts\demo.ps1`. Bei Änderungen an einem der beiden Skripte das andere mitziehen.

## Stolpersteine

- Eine `android layout`-Sitzung belegt UiAutomation, danach startet der Maestro-Treiber nicht mehr („driver did not start up in time“). Vor dem Flow `adb -s <serial> shell am force-stop com.android.cli.interact.instrumentation`.
- Beträge und Einheiten verbindet die App mit geschütztem Leerzeichen, `€/L` und `L/100 km` mit unsichtbarem Wortverbinder (U+2060). Die Muster nutzen dafür `.`, in vorgelesenen Beschriftungen (Diagramm, Tankstellenkarte) fehlt der Wortverbinder (`.?`).
- Unterflows (`common/`) haben keinen `env`-Kopf, der würde den Aufrufer überschreiben.
- Die Systemdialoge des Emulators sind englisch („Don’t allow“), die Muster akzeptieren auch die deutschen Texte.
