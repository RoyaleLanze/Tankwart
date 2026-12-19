# Tankwart

Android-App zum Erfassen von Betankungen, mit Verbrauch und Kosten pro Monat und der günstigsten Tankstelle in der Nähe. DHBW-Studienprojekt von @SealJonny und @RoyaleLanze.

**Stack:** React Native + Expo (TypeScript), react-native-paper, Supabase (Auth, Postgres + RLS, Storage, Edge Functions), Tankerkönig-API.

- Anforderungen: [`docs/requirements.md`](docs/requirements.md)
- Architekturentscheidungen: [`docs/adr/`](docs/adr/)
- Design und Mockups: [`docs/design/`](docs/design/)

## Abgabe und Bewertung

Für die Bewertung läuft das Backend in der Supabase Cloud (Region EU, Irland). Dort sind alle Migrationen eingespielt, der Storage-Bucket für Belegfotos mit seinen Policies ist aktiv, und die Edge Function `prices` liefert echte Preise von Tankerkönig. Der API-Key liegt nur als Secret in Supabase, nicht in der App.

**APK und Zugänge:** Die fertige APK und die Zugangsdaten für zwei Testkonten liegen in der Moodle-Abgabe, nicht im Repository. Beide Konten haben Fahrzeuge und Betankungen über mehrere Monate, damit Verlauf und Statistik gefüllt sind. Die APK ist ein lokaler Release-Build (kein EAS) mit den Cloud-Werten und läuft auf Android ab Version 7. Zur Installation muss auf dem Gerät „Unbekannte Apps installieren“ für den Dateimanager bzw. Browser erlaubt sein.

Die Auth-Einstellungen entsprechen der lokalen Instanz: keine E-Mail-Bestätigung bei der Registrierung, Passwort mit mindestens 8 Zeichen. Man kann also auch ein eigenes Konto anlegen.

**Einschränkungen:**

- Die APK ist mit dem Debug-Schlüssel von Android signiert. Für die Bewertung reicht das, für eine Veröffentlichung im Play Store bräuchte es einen eigenen Release-Schlüssel.
- Die Registrierung ist offen. Supabase lässt pro IP-Adresse 30 Anmelde- und Registrierungsversuche in 5 Minuten zu. Weil es keine E-Mail-Bestätigung gibt, verrät die Registrierung, ob eine Adresse schon ein Konto hat. Dieses Risiko haben wir bewusst in Kauf genommen. Fremde Daten sind trotzdem nicht erreichbar, dafür sorgt RLS.
- Das kostenlose Supabase-Projekt pausiert nach etwa einer Woche ohne Zugriffe. Wir nutzen es bis zur Bewertung regelmäßig. Antwortet die App trotzdem nur mit Verbindungsfehlern, bitte kurz bei @SealJonny oder @RoyaleLanze melden, dann reaktivieren wir es im Dashboard.
- Die Sprache der App (Deutsch oder Englisch) richtet sich nach der Systemsprache und wird nur beim App-Start gelesen. Ein Wechsel in den Android-Einstellungen greift nach einem Neustart der App.
- Mit der Android-Einstellung „Fetter Text“ werden einzelne Texte am Anmeldebildschirm gekürzt (z. B. „Registrier…“). React Native kennt den Gewichts-Offset dieser Einstellung nicht, deshalb kann die App das Layout nicht darauf anpassen. Die große Systemschrift ist davon nicht betroffen, dafür stapelt die App ihre Elemente.

## Setup

### Voraussetzungen

- Node.js 24, Docker (für die lokale Supabase-Instanz)
- Android Studio mit Emulator bzw. ein Android-Gerät mit USB-Debugging

### App

```bash
npm install
cp .env.example .env      # Werte eintragen, siehe unten
npm run android           # lokaler Build und Start auf dem Emulator
```

Danach reicht für die tägliche Arbeit `npm start`.

### Supabase lokal

Die Supabase CLI ist als devDependency installiert und wird über `npx supabase` aufgerufen.

```bash
npx supabase start        # startet Postgres, Auth, Storage usw. in Docker, wendet Migrationen und Seeds an
npx supabase status       # zeigt URLs und Keys
npx supabase stop         # beendet die Instanz
```

In `.env` den `PUBLISHABLE_KEY` aus `npx supabase status` eintragen. Der Android-Emulator erreicht den Rechner unter `10.0.2.2` (bereits in `.env.example` gesetzt). Studio (Datenbank-UI) läuft unter http://127.0.0.1:54323.

Datenbank neu aufsetzen (löscht alle lokalen Daten, spielt Migrationen und die Seed-Dateien `supabase/seed/users.sql` und `supabase/seed/demo-data.sql` neu ein):

```bash
npx supabase db reset
```

Der Seed legt zwei Testnutzer mit Betankungen über rund 12 Monate an (beim Corsa rund 10). Die Zugangsdaten gelten **nur lokal**, der Seed wird nie in die Cloud gespielt (`db push --remote` überträgt nur Migrationen). Deshalb gegen die Cloud **nie** `db reset --remote` oder `db push --remote --include-seed` ausführen, sonst gäbe es dort zwei Konten mit öffentlich bekanntem Passwort. Als Schutz bricht `users.sql` ab, sobald `auth.users` nicht leer ist.

| E-Mail | Passwort | Fahrzeuge |
|---|---|---|
| `nutzer-a@tankwart.local` | `tankwart-lokal` | Golf (E10, aktiv), Corsa (E5) |
| `nutzer-b@tankwart.local` | `tankwart-lokal` | Passat (Diesel) |

Die Daten sind relativ zum Tag des Resets erzeugt, die letzte Betankung liegt höchstens zwei Tage davor. Ein erneutes `db reset` holt sie also auf den aktuellen Monat.

### Supabase Cloud

Einmalig, im **eigenen Terminal** (interaktiv, nicht über Claude Code):

```bash
npx supabase login
npx supabase link --project-ref <project-ref>   # Dashboard → Project Settings → General → Project ID
```

Die Datenbank-Befehle der CLI (`db push`, `db reset`, `migration list`) zielen ohne weitere Angabe auf die **lokale** Instanz. Für das verknüpfte Cloud-Projekt braucht es `--remote`. `functions deploy` und `secrets` zielen immer auf die Cloud.

```bash
npx supabase db push --remote --dry-run        # zeigt, welche Migrationen in der Cloud fehlen
npx supabase db push --remote                  # spielt sie ein (nur Migrationen, kein Seed)
npx supabase functions deploy prices           # deployt die Edge Function für Spritpreise
npx supabase functions deploy delete-account   # deployt die Kontolöschung
```

Den Tankerkönig-Key im Dashboard unter Edge Functions → Secrets als `TANKERKOENIG_API_KEY` eintragen. `npx supabase secrets set TANKERKOENIG_API_KEY=…` geht auch, dann steht der Key aber in der Shell-History. `PRICES_MOCK` bleibt in der Cloud ungesetzt, dann liefert die Function echte Preise.

Für die App gegen die Cloud stehen in `.env` die Projekt-URL und der Publishable Key aus dem Dashboard (Project Settings → API Keys).

### Eigene Backend-Instanz

Die App läuft auch mit einem eigenen Supabase-Projekt, ohne Zugriff auf unseres. Schema, RLS, Storage, Edge Functions, Auth-Einstellungen, Seed-Daten und die Umstellung der App stehen Schritt für Schritt in [`docs/eigenes-backend.md`](docs/eigenes-backend.md).

## Tests

```bash
npm run lint
npm run typecheck
npm test
```

`npm test` führt die Jest-Tests für `logic/` und einzelne Komponenten aus (`*.test.tsx`, React Native Testing Library mit `renderWithProviders` aus `src/test/`). Sie prüfen Barrierefreiheit und bedingte Inhalte, keine Snapshots.

Datenbank-Tests (pgTAP, RLS mit zwei Testnutzern) gegen die laufende lokale Instanz:

```bash
npx supabase test db      # führt supabase/tests/*.sql aus, jede Datei in einer Transaktion mit Rollback
```

Die E2E-Tests (Maestro) folgen mit den jeweiligen Features.

### E2E-Build (Release gegen lokales Supabase)

Ein Release-Build blockiert unverschlüsseltes HTTP, das lokale Supabase (`http://10.0.2.2:54321`) hat aber kein TLS. Nur bei exakt `E2E=1` setzt `app.config.ts` deshalb `usesCleartextTraffic` im Manifest, bei jedem anderen Wert entfernt es das Flag. Voraussetzung: `.env` zeigt auf `10.0.2.2:54321`, Supabase läuft, Metro nicht. `E2E` nie in `.env` oder per `export` setzen, nur vor dem jeweiligen Befehl. Alle Befehle laufen im Repo-Root:

```bash
E2E=1 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk
```

### Abgabe-Build und Prüfung

Danach aufräumen und den Abgabe-Build ohne Flag bauen. Vorher `.env` auf die https-Cloud-URL setzen, denn die Werte werden beim Bundle-Bau eingebrannt:

```bash
E2E=0 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)
```

Die fertige APK prüfen, die Ausgabe muss leer sein (ein Treffer bedeutet: Flag enthalten):

```bash
AAPT2=$(ls -d ~/Android/Sdk/build-tools/*/ | sort -V | tail -1)aapt2
"$AAPT2" dump xmltree --file AndroidManifest.xml android/app/build/outputs/apk/release/app-release.apk | grep -i cleartext
```

### Edge Function `prices`

Deno muss nicht installiert sein, es läuft über `npx deno@2`. Die Befehle im Funktionsordner ausführen, damit Deno dessen `deno.json` nutzt:

```bash
cd supabase/functions/prices && npx deno@2 test
```

Lokal im Mock-Modus (feste Beispielpreise, kein Tankerkönig-Key nötig): `cp supabase/functions/.env.example supabase/functions/.env` und darin `PRICES_MOCK=true` lassen, danach `npx supabase start` bzw. `npx supabase functions serve`. Für echte Preise `PRICES_MOCK=false` und `TANKERKOENIG_API_KEY` setzen, in der Cloud nur als Secret (siehe [Supabase Cloud](#supabase-cloud)).

Auch im Mock-Modus lehnt die Function Positionen außerhalb Deutschlands ab (`outsideGermany`). Der Emulator braucht deshalb einen Standort in Deutschland, z. B. Karlsruhe (Reihenfolge Länge, Breite): `adb -s <serial> emu geo fix 8.4037 49.0069`.

### Edge Function `delete-account`

Die Unit-Tests laufen ohne Datenbank. Der Integrationstest läuft nur mit lokalem Supabase (`npx supabase start`) und den Keys aus `npx supabase status`, sonst wird er übersprungen:

```bash
cd supabase/functions/delete-account
eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
SUPABASE_URL=$API_URL SUPABASE_ANON_KEY=$ANON_KEY SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY \
  npx deno@2 test --allow-env --allow-net --allow-read
```

## KI-Reflexion

### Werkzeuge

Den Großteil des Codes hat Claude Code (Anthropic) direkt im Repository geschrieben. Gesteuert wird das über `CLAUDE.md` und die Dateien unter `.claude/`. Die Hauptsitzung ist ein Orchestrator: Sie liest das Issue, schneidet es in PRs unter 300 Zeilen, gibt Aufträge an Subagents und mergt nach festen Regeln. Code und Tests schreiben nur die Subagents, jeder in einem eigenen Git-Worktree. Es gibt sechs davon: `backend`, `mobile`, `qa-tester` und die drei Prüfer `code-reviewer`, `security-reviewer` und `ux`, die nur lesen dürfen. Welches Modell ein Auftrag bekommt (Opus, Sonnet oder Haiku), steht als Tabelle in `.claude/orchestrator.md`.

Dazu kamen zwei Plugins. Das Expo-Plugin liefert die Doku passend zu SDK 58. Das Android-CLI-Plugin bringt Claude bei, den Emulator zu starten, den UI-Baum zu lesen und Screenshots zu machen. Unter Windows lief das meist über die gleichwertigen adb-Befehle aus `CLAUDE.md`. Für die Barrierefreiheit war das der wichtigste Teil, weil Touch-Ziele und TalkBack-Labels nur im UI-Baum sichtbar sind.

Entschieden haben immer wir beide: Architektur, neue Abhängigkeiten, Datenmodell und Scope liegen als ADR unter `docs/adr/`. Claude hat dafür Optionen mit Empfehlung vorbereitet.

### Wofür wir KI eingesetzt haben

- Umsetzung einzelner Issues, mit Tests in derselben PR (Jest, pgTAP, Deno, Maestro)
- Reviews vor jedem Merge: `code-reviewer` immer, `security-reviewer` bei RLS, Auth, Storage und Konfiguration, `ux` bei Screens
- Prüfung auf dem Emulator: Pixel in dp umrechnen, TalkBack-Labels lesen, große Systemschrift, Netz aus, Standort verweigert
- PR-Beschreibungen mit den Abschnitten „Für das Übergabegespräch“ und „KI-Notiz“, die wir wöchentlich nachgelesen haben

### Wo die KI danebenlag

Die KI-Notizen in den PRs zeigen ein paar Fehler, die immer wieder vorkamen.

Am häufigsten waren grüne Tests, die nichts prüfen. Die ersten pgTAP-Tests für RLS waren 18 von 18 grün, an drei Stellen aber ohne Aussage: Eine gelöschte Zeile lieferte NULL wie eine leere Notiz, `lives_ok` ist auch bei null betroffenen Zeilen grün, und anon lief noch mit den Claims von Nutzer A (#51). Ein Jest-Test hätte nie fehlschlagen können, weil `toContain` keine Asymmetric Matcher kennt (#58). Beim Timeout für Supabase-Anfragen hat der Test einen `DOMException("AbortError")` simuliert. React Native liefert aber einen namenlosen `Error`, und postgrest hat deshalb viermal wiederholt (#155). Die Gegenprobe ist einfach: den Test einmal ohne den Fix laufen lassen (#58).

Vieles fiel erst auf dem Gerät auf, obwohl Lint und Jest grün waren. Der Auth-Guard nach dem Muster der Expo-Doku scheiterte beim Kaltstart (#63). Die Wiederholungen von supabase-js und TanStack Query addierten sich auf 35 Sekunden (#81). `hitSlop` am ⋮-Button wirkte auf Android gar nicht (#96). Bei großer Systemschrift brachen Zahlen und Wörter auseinander (#206, #362). Daraus ist die Regel in `CLAUDE.md` entstanden, dass eine UI-Aufgabe erst fertig ist, wenn sie auf dem Emulator lief.

Einige Fehler kamen von den Werkzeugen und der Umgebung. Agents haben in mehr als zehn PRs Prettier über ganze Ordner laufen lassen. Unter Windows mit `core.autocrlf` hat das wegen der Zeilenenden fremde Dateien umgeschrieben, in #198 waren es 275 Dateien (auch #314). In #340 hat es eine große JSON-Datei neu formatiert, der erste Commit hatte rund 18.000 Zeilen Diff. Das Edit-Werkzeug hat Escapes wie `\u2060` als unsichtbares Rohzeichen geschrieben, ein Test hat das Zeichen dadurch nicht mehr geprüft (#206). Ein Metro-Server, den ein früherer Agent nicht beendet hatte, lieferte einem späteren Agent ein altes Bundle, und der hielt das fast für einen Codefehler (#172). Selbstauskünfte der Agents („alles beendet“, „Escapes geprüft“) prüft der Orchestrator deshalb nach.

Auch die Aufträge des Orchestrators enthielten falsche Annahmen. Er nahm an, die Reihenfolge im JSX bestimme den Fallback der Expo-Router-Guards. Der Agent hat das auf dem Emulator widerlegt und im Quellcode die Sortierung nach Namenslänge gefunden (#176). Er setzte HTTP 401 mit „Sitzung abgelaufen“ gleich, die Edge Function meldet 401 aber auch bei einer Störung der Auth (#228). Anfangs hat er außerdem selbst implementiert statt zu delegieren. Daraus ist `.claude/orchestrator.md` entstanden (#85).

Parallele Agents brauchen eine gemeinsame Grundlage. Drei Agents haben die Monatslogik für die Statistik je selbst gebaut, mit unterschiedlichen Definitionen für den Durchschnittspreis. Das haben wir verworfen und ein gemeinsames Modul gebaut (#71). Zwei parallele Migrationen hatten denselben Zeitstempel (#70).

### Beispiele

_Folgt zur Abgabe: pro Person ein eigenes Beispiel mit Commit, bei dem KI-Code korrigiert oder verworfen wurde._

Preisdaten: [Tankerkönig.de](https://www.tankerkoenig.de) / MTS-K, Lizenz CC BY 4.0.
