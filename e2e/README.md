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

Zusätzlicher Flow, keiner der sieben Abläufe aus den Anforderungen: `08-refueling-detail.yaml` öffnet eine Betankung im Verlauf, bearbeitet und löscht sie.

## Voraussetzungen

- Maestro (`~/.maestro/bin` im `PATH`), Android-SDK, Docker
- `.env` mit `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321` und dem lokalen Key (siehe `.env.example`)
- `supabase/functions/.env` mit `PRICES_MOCK=true` (Mock-Tankstellen statt Tankerkönig, kein Key nötig): `cp supabase/functions/.env.example supabase/functions/.env`, der Beispielwert passt schon
- Das Gerät braucht Deutsch als Systemsprache, weil `clearState` die App-Sprache zurücksetzt und die Flows deutsche Texte prüfen; `scripts/e2e.sh` setzt die Sprache nicht.

## Ablauf

### Mit Skript

```bash
scripts/e2e.sh                  # bauen und alle Flows
scripts/e2e.sh 02 06            # nur diese Flows (Nummer oder Dateiname, auch gekürzt: 04-stats)
scripts/e2e.sh --no-build 07    # vorhandene APK installieren statt bauen
```

`e2e.sh` läuft unter Linux und WSL (braucht `setsid` und GNU `sed`). Unter Windows macht `scripts\e2e.ps1 [-NoBuild] [Flows]` dasselbe (Windows PowerShell 5.1 genügt, dazu `npx.cmd` und `curl.exe`), Aufruf aus dem Repo-Ordner mit `.\scripts\e2e.ps1`. Blockiert die Ausführungsrichtlinie das Skript, hilft `powershell -ExecutionPolicy Bypass -File scripts\e2e.ps1`. Bei Änderungen an einem der beiden Skripte das andere mitziehen.

Das Skript prüft Docker, adb, Maestro, die Plattform-Voraussetzungen, `.env` und `PRICES_MOCK=true`, startet Supabase und, falls die Edge Function nicht antwortet, `supabase functions serve` (wird am Ende wieder beendet), startet `tankwart-e2e` (Serial per AVD-Name) und prüft die Tastatur, baut den E2E-Release-Build, installiert die APK, beendet den Layout-Treiber, setzt den Standort und führt die Flows aus. Am Ende steht eine Übersicht mit Ergebnis und Dauer pro Flow, der Exit-Code ist bei einem Fehler ungleich 0.

Für den Lauf setzt es `hw.keyboard=no` in der AVD-Konfiguration (Bildschirmtastatur, ein laufender Emulator mit Hardware-Tastatur wird dafür neu gestartet) und danach immer wieder `yes`, auch bei Abbruch mit Strg+C. Ein im Skript gestarteter Emulator läuft danach weiter.

### Von Hand

Alle Befehle im Repo-Root.

```bash
# 1. Supabase starten (liest supabase/functions/.env, die Edge Function läuft im Mock-Modus)
#    Metro darf nicht laufen. `supabase start` allein bediente die Function nicht (beobachtet bei
#    laufendem Supabase). Antwortet sie nicht: npx supabase functions serve, in einem zweiten Terminal
npx supabase start

# 2. Release-Build mit erlaubtem Klartext-HTTP bauen (Details: README, Abschnitt E2E-Build)
E2E=1 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)

# 3. Emulator mit Bildschirmtastatur starten (siehe unten), Serial ermitteln und die APK installieren
sed -i 's/^hw\.keyboard=.*/hw.keyboard=no/' ~/.android/avd/tankwart-e2e.avd/config.ini
android emulator start tankwart-e2e
adb devices                      # z. B. emulator-5554
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk

# 4. Flows laufen lassen (ein Flow oder alle)
maestro --device <serial> test e2e/04-stats.yaml
maestro --device <serial> test e2e/
```

Mit `hw.keyboard=yes` (Standard von `tankwart-e2e`) zeigt Android keine Bildschirmtastatur, Maestros `hideKeyboard` sendet dann Zurück und schließt die App, alle Flows sind rot. Deshalb in Schritt 3 `no` setzen. Ein laufender Emulator liest den Wert erst nach einem Neustart (`android emulator stop tankwart-e2e`). Nach dem Lauf wieder auf `yes` stellen (Demo, Eingabe über die Laptop-Tastatur).

Flow 04 berechnet den aktuellen Monat aus der Uhr des Hosts, die App nutzt die Uhr des Emulators: Datum und Zeitzone müssen übereinstimmen, sonst ist der Flow rund um den Monatswechsel rot.

`maestro test e2e/` führt nur die Flows direkt im Ordner aus, `common/` wird übersprungen (mit Maestro 2.13.0 geprüft).

Nach jedem Kaltstart des Emulators stellt ein Snapshot einen alten Build her, dann die APK neu installieren. Der Build bringt die Supabase-URL beim Bundle-Bau mit, ein geänderter Flow braucht dagegen keinen neuen Build.

## Demo vorbereiten

`scripts/demo.sh [apk]` richtet alles für eine Vorführung ein: prüft Docker, adb und `PRICES_MOCK=true`, startet Supabase und den Emulator `tankwart-e2e` (Serial per AVD-Name), fragt vor einem `db reset` nach (Standard: nein), installiert die APK (Standard: neueste `app-release-*.apk` in `~/tankwart-demo/`), setzt den Standort auf Stuttgart und startet die App. Zugangsdaten des Seed-Nutzers stehen in `supabase/seed/users.sql`.

Unter Windows macht `scripts\demo.ps1 [apk]` dasselbe (Windows PowerShell 5.1 genügt, APK-Ordner `$HOME\tankwart-demo`), Aufruf aus dem Repo-Ordner mit `.\scripts\demo.ps1`, Beenden mit `.\scripts\demo.ps1 stop`. Blockiert die Ausführungsrichtlinie das Skript, hilft `powershell -ExecutionPolicy Bypass -File scripts\demo.ps1`. Bei Änderungen an einem der beiden Skripte das andere mitziehen. Beide versuchen den App-Start bis zu fünfmal, weil der Emulator direkt nach dem Kaltstart kurz `offline` melden kann. Unter Windows ist dieser Fall nicht nach einem Kaltstart getestet, nur unter Linux.

## Offline-Fehlerfall von Hand prüfen

Für eine offline erfasste Betankung, die der Server später ablehnt, gibt es keinen Maestro-Flow. Die Logik dahinter prüfen Jest-Tests (`failedActions`, `failedRefuelings`, `useNewRefuelingSave`), die Oberfläche dieser Ablauf auf dem Emulator `tankwart` (Debug-Build, lokales Supabase):

1. Netz aus: `adb -s <serial> shell svc wifi disable && adb -s <serial> shell svc data disable`
2. Betankung mit heutigem Datum und einem neuen Kilometerstand erfassen (z. B. 1 km über dem letzten). Sie erscheint im Verlauf mit „Noch nicht gesendet“.
3. Auf dem Server dieselbe Betankung anlegen: gleiches Fahrzeug, gleicher Tag, gleicher Kilometerstand. Entweder auf einem zweiten Gerät mit demselben Konto oder direkt in der Datenbank: `docker exec supabase_db_tankwart psql -U postgres -c "insert into refuelings (vehicle_id, refueled_on, volume_ml, price_per_liter_tenth_cents, total_cents, odometer_km, station_name) values ('<fahrzeug-id>', current_date, 30000, 1759, 5277, <km>, 'Konflikt')"`
4. Netz an (`svc wifi enable`, `svc data enable`). Das Senden scheitert, der Eintrag zeigt „Nicht gespeichert“ mit dem Grund (Kilometerstand schon vorhanden).
5. Detail öffnen: „Korrigieren“ und „Verwerfen“ sind da, „Erneut senden“ nicht (der Server hat abgelehnt).
6. „Korrigieren“ öffnet das Formular mit den Werten. Zurück ohne Speichern: der Eintrag bleibt „Nicht gespeichert“. Erneut korrigieren, Kilometerstand ändern, speichern: der Eintrag ist gespeichert, kein Duplikat.
7. Für „Verwerfen“ Schritte 1–4 wiederholen, dann „Verwerfen“ bestätigen: der Eintrag ist weg, auch nach einem Neustart der App.
8. Abmelde-Dialog: nach Schritt 2 oder 4 in den Einstellungen auf „Abmelden“ tippen. Der Dialog nennt die Zahl der nicht gesendeten Betankungen. Danach mit „Abbrechen“ schließen.

„Erneut senden“ erscheint nur nach einem Netzfehler oder einer abgelaufenen Anmeldung (`sessionExpired` nach allen automatischen Wiederholungen). Beides lässt sich von Hand kaum auslösen, Netzfehler wiederholt die App von selbst. Diesen Fall decken die Jest-Tests ab.

## Stolpersteine

- Eine `android layout`-Sitzung belegt UiAutomation, danach startet der Maestro-Treiber nicht mehr („driver did not start up in time“). Vor dem Flow `adb -s <serial> shell am force-stop com.android.cli.interact.instrumentation`.
- Beträge und Einheiten verbindet die App mit geschütztem Leerzeichen, `€/L` und `L/100 km` mit unsichtbarem Wortverbinder (U+2060). Die Muster nutzen dafür `.`. Vorgelesene Beschriftungen (Kacheln, Diagramm, Tankstellenkarte, Beträge) schreiben Einheiten aus ("5,0 Liter pro 100 Kilometer", "1.100 Kilometer", "1 Euro 75,9 Cent pro Liter", "123,16 Euro") und enthalten dafür keinen Wortverbinder und kein geschütztes Leerzeichen, die Flows matchen sie als Klartext. Nur sichtbare Beträge mit €-Zeichen behalten das geschützte Leerzeichen, etwa „72,00 €“ in der Verlaufszeile, in Flows `72,00.€`.
- Unterflows (`common/`) haben keinen `env`-Kopf, der würde den Aufrufer überschreiben.
- Die Systemdialoge des Emulators sind englisch („Don’t allow“), die Muster akzeptieren auch die deutschen Texte.
