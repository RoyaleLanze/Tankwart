# Tankwart

Android-App zum Erfassen von Betankungen (Verbrauch und Kosten pro Monat) und zum Finden der günstigsten Tankstelle in der Nähe. DHBW-Studienprojekt für ein Zweierteam.

- **Stack:** React Native + Expo SDK 58 (Expo Router, TypeScript strict), react-native-paper (Material Design 3), Supabase (EU) mit Auth, Postgres + RLS, Storage und Edge Functions, Spritpreise über die Tankerkönig-API (nur über die Edge Function).
- **Anforderungen:** `docs/requirements.md` (M1–M15 sind verbindlich).
- **Entscheidungen:** `docs/adr/`
- **Design:** `docs/design/` (Mockup-Link, `design-system.md` mit Komponentenregeln, `tokens.json`)
- **Abgabe:** 20.12.2026. Übergabegespräch davor.

## Wer entscheidet

Es gibt genau zwei Entscheider: **@SealJonny** und **@RoyaleLanze**. Für jede Entscheidung reicht einer von beiden, es müssen nie beide zustimmen. Claude und die Subagents schlagen vor, sie entscheiden nicht. Einzige Ausnahme: Der Orchestrator merged PRs, wenn die Merge-Regeln (unten) erfüllt sind.

- Architektur, neue Abhängigkeiten, Datenmodell, Scope-Änderungen: als ADR anlegen (`docs/adr/`, Vorlage `0000-template.md`) und die Optionen mit Empfehlung darlegen. Hat der Mensch der Sitzung gewählt, wird die ADR mit Status `Accepted` und der gewählten Option eingereicht. Code, der von der ADR abhängt, wird erst mit oder nach ihr gemergt.
- Unklar, ob etwas eine wichtige Entscheidung ist? Dann ist es eine. Nachfragen.

## Oberste Regel: Code bleibt überschaubar

Beide Teammitglieder müssen im Übergabegespräch die Architektur und ihren Code erklären können. Reines Vibe Coding ist laut Projektbeschreibung unzulässig. Deshalb:

- **Klein bleiben.** Zielgröße für die ganze App: wenige tausend Zeilen. Eine PR ≈ ein Issue, möglichst < 300 Zeilen Diff ohne Lockfiles und generierte Dateien.
- **Nur bauen, was ein Issue verlangt.** Keine Abstraktion auf Vorrat, keine Features „für später“, keine NICE-TO-HAVEs vor den MUST-HAVEs.
- **Bibliothek vor Eigenbau**, aber jede neue Abhängigkeit ist eine Entscheidung (ADR oder Absprache). Vorher auf https://reactnative.directory/ prüfen (gepflegt, Expo-kompatibel). Entwicklerwerkzeuge, die nicht in die App eingehen (Claude-Plugins, CLI-Tools für den Emulator), brauchen keine ADR. Abgesprochen werden sie über den menschlichen Review der PR, die sie in `CLAUDE.md` bzw. `.claude/` einträgt.
- **Erklären statt nur liefern.** Nach jeder Umsetzung kurz erklären: warum so, welche Alternative, was man im Gespräch wissen muss. Bei lehrreichen Stellen anbieten, dass ein Mensch sie selbst schreibt.
- Keine großen generierten Codeblöcke ohne Erklärung, kein auskommentierter Code, keine TODO-Friedhöfe.

## Architektur

Schichten mit klarer Abhängigkeitsrichtung: **UI → Hooks → API/Repository → Supabase**. Die Domänenlogik ist rein und hängt von nichts ab.

```
src/app/                Expo Router: nur Routen (Screens, Layouts), keine Datenzugriffe
src/components/         wiederverwendbare, präsentationale UI-Komponenten
src/features/<bereich>/ vehicles | refuelings | stations | stats | auth
  logic/                reine TypeScript-Funktionen (Berechnung, Validierung), ohne React und ohne IO
  api/                  einziger Ort mit Supabase-/Edge-Function-Aufrufen für diesen Bereich
  hooks/                verbinden api + logic mit der UI (Laden, Fehler, Cache)
  types.ts
src/lib/                Supabase-Client, Theme, gemeinsame Helfer
supabase/               migrations/, functions/, tests/ (pgTAP), seed/
e2e/                    Maestro-Flows
```

Muster, die wir bewusst nutzen (im Gespräch erklärbar):
- **MVVM-artig:** Screen = View, Feature-Hook = ViewModel, `api/` = Repository, `logic/` = Model/Domäne.
- **Repository-Pattern:** Screens und Komponenten importieren nie `supabase` direkt.
- **Container/Presentational:** Screens holen die Daten über Hooks, Komponenten bekommen Props und sind ohne Backend testbar.
- **Single Source of Truth:** Server-Daten liegen im Daten-Cache (siehe ADR), nicht dupliziert in lokalem State.

## Code-Regeln und Code Smells

- TypeScript `strict`, kein `any`, keine `@ts-ignore`. Supabase-Typen werden aus dem Schema generiert.
- Code, Bezeichner, Kommentare und Entwickler-Fehlermeldungen auf Englisch. UI-Texte auf Deutsch, aber nie fest im Code: neue UI nutzt ausschließlich Übersetzungsschlüssel (`t("bereich.schluessel")`, Texte in `src/locales/`, siehe ADR 0016).
- Komponenten < ~150 Zeilen, Funktionen < ~40 Zeilen. Wird es länger: aufteilen.
- **Keine Magic Numbers:** Fachgrenzen aus M4/M10 (0,50–4,00 €/L, Tankgröße × 1,1, 2.000 km, 80 %, 2 km) stehen als benannte Konstanten in `logic/`.
- Keine Duplikation (Formatierung von Preisen, Datum und Liter einmal zentral), keine Boolean-Flag-Parameter, kein Prop-Drilling über mehr als 2 Ebenen, keine God-Components.
- Jeder Screen hat Lade-, Leer- und Fehlerzustand (M15). Fehler werden dem Nutzer verständlich angezeigt, nie still verschluckt.
- Styling nur über das Theme (Tokens aus `docs/design/tokens.json`), keine fest verdrahteten Farben. Touch-Ziele ≥ 48 dp, Kontrast ≥ 4,5:1, Farbe nie als einziger Bedeutungsträger.
- Secrets nie im App-Code oder in Git. Der Tankerkönig-Key liegt nur als Supabase-Secret. Der Anon-Key ist öffentlich und darf in `.env`/`app.config`.

## Emulator: entwickeln und testen

Änderungen an der App werden auf dem Emulator geprüft, nicht nur per Lint und Jest. Das gilt für Menschen und Agents.

- AVDs: `tankwart` (Entwicklung) und `tankwart-e2e` (sauberes Gerät für Maestro bzw. zweiten Testnutzer), beide Pixel 8, Android 36
- Starten: `android emulator start tankwart` (kehrt erst zurück, wenn das Gerät gebootet ist). Liste: `android emulator list`, stoppen: `android emulator stop tankwart` (AVD-Name, keine Serial).
- **Serial immer zuerst ermitteln** mit `adb devices` (z. B. `emulator-5554`) und bei **jedem** Gerätebefehl angeben, auch wenn gerade nur ein Gerät läuft: `adb -s <serial> …`, `android layout --device=<serial>`, `android screen capture --device=<serial>`. Unten steht `<serial>` für diesen Wert.
- App bauen und installieren: `npm run android` (lokaler Gradle-Build, **kein EAS**). Danach reicht `npm start` und in der App neu laden.
- Prüfen (nur lesend):
  - `android layout --device=<serial> -p` liefert den UI-Baum als JSON mit `text`, `content-desc`, `center` und `interactions`.
  - `android screen capture --device=<serial> -o /tmp/screen-<serial>.png` macht einen Screenshot, den man dann ansieht. Die Serial im Dateinamen verhindert, dass sich parallele Agents überschreiben.
  - Findet `layout` ein Element nicht: `android screen capture --device=<serial> --annotate -o /tmp/annotated-<serial>.png`, dann `android screen resolve --screenshot /tmp/annotated-<serial>.png --string "#3"`.
  - Eingaben: `adb -s <serial> shell input tap|text|swipe|keyevent` auf die `center`-Koordinaten.
- Barrierefreiheit prüfen: `android layout --device=<serial> --full -p`, denn ohne `--full` fehlen Elemente ohne Text, Label und Interaktion, also genau die unbeschrifteten Icons. `bounds` sind Pixel: dp = px ÷ (Dichte ÷ 160). Die Dichte liefert `adb -s <serial> shell wm density`; gibt es eine „Override density“, gilt die, sonst „Physical density“. Pixel 8 (420 dpi): Faktor 2,625, ein 48-dp-Touch-Ziel ist mindestens 126 px groß. `bounds` enthalten kein `hitSlop`, ein zu kleiner Wert bei Paper-`IconButton` ist deshalb im Code gegenzuprüfen.
- Ohne `android`-Binary (Fallback): Starten mit `~/Android/Sdk/emulator/emulator -avd tankwart &` und `adb -s <serial> wait-for-device shell 'while [ -z "$(getprop sys.boot_completed)" ]; do sleep 2; done'`, Screenshot mit `adb -s <serial> exec-out screencap -p > /tmp/screen-<serial>.png`, UI-Baum mit `adb -s <serial> shell uiautomator dump /sdcard/ui.xml && adb -s <serial> pull /sdcard/ui.xml /tmp/ui-<serial>.xml`.
- Supabase lokal ist vom Emulator unter `10.0.2.2:54321` erreichbar.
- Fehlerzustände gezielt auslösen (ändert das Gerät, nur `qa-tester` und Menschen): Netz aus mit `adb -s <serial> shell svc wifi disable && adb -s <serial> shell svc data disable` (danach wieder `enable`), Standort setzen mit `adb -s <serial> emu geo fix <lon> <lat>`, Berechtigungen zurücksetzen mit `adb -s <serial> shell pm reset-permissions de.dhbw.tankwart`.
- Eine UI-Aufgabe ist erst fertig, wenn sie auf dem Emulator lief und ein Screenshot geprüft wurde.

## Tests

- **Jest:** jede Funktion in `logic/` (Verbrauch nach Volltank-Methode, Validierung, Statistik, Ersparnis) mit Randfällen.
- **pgTAP:** RLS mit zwei Testnutzern. Nutzer A darf Daten von B weder lesen noch schreiben.
- **Deno-Tests:** Edge Function (Cache, Mock-Modus, Fehlerfälle).
- **Maestro:** die sieben E2E-Abläufe aus `docs/requirements.md`. Bauen und Laufenlassen in einem Schritt: `scripts/e2e.sh [--no-build] [Flows]` (Linux/WSL) bzw. `scripts\e2e.ps1 [-NoBuild] [Flows]` (Windows), Details in `e2e/README.md`.
- Neue Logik kommt mit Tests in derselben PR.

## Workflow

1. Jede Arbeit hat ein GitHub-Issue auf dem Board. Branch: `feat/<issue>-kurz`, `fix/…`, `chore/…`, `docs/…`
   - Wer ein Issue anfängt, weist es sich vorher zu (`gh issue edit <nr> --add-assignee @me`) und schiebt es auf dem Board auf „In Progress“. Issues werden nicht vorab verteilt.
   - Claude prüft vor Arbeitsbeginn die Zuweisung (`gh issue view <nr>`). Ist das Issue frei, fragt Claude einmal („#50 ist frei, soll ich es dir zuweisen?“) und weist es nach Bestätigung zu. Ist es jemand anderem zugewiesen, fasst Claude es nicht an.
2. **Commits:** klein und häufig, Nachricht einzeilig und kurz im Conventional-Commits-Stil (`feat: add fuel consumption calc`). **Kein** `Co-Authored-By`-Trailer.
3. **PR** mit `Closes #<nr>` und ausgefüllter Vorlage. Gemergt wird nach den Merge-Regeln (unten), per Merge-Commit (kein Squash), damit die einzelnen Schritte in der Historie sichtbar bleiben.
4. Vor einer PR müssen `npm run lint`, `npm run typecheck` und `npm test` grün sein.
5. Lehrreiche KI-Korrekturen (Code verworfen oder korrigiert) in der PR unter „KI-Notiz“ festhalten. Daraus entsteht die KI-Reflexion in der README.

## Merge-Regeln

Der Orchestrator (Claude in der Hauptsitzung) merged eine PR selbst und ohne menschlichen Review, wenn **alle** Punkte erfüllt sind:

1. **Eigenes Issue:** Die PR schließt ein Issue, das dem Menschen der aktuellen Sitzung zugewiesen ist.
2. **Checks grün:** CI (lint, typecheck, Jest). Neue Logik hat Tests in derselben PR. Bei Änderungen in `supabase/` zusätzlich `npx supabase test db` und die Deno-Tests lokal, mit Ausgabe in der PR. Bei UI-Änderungen auf dem Emulator geprüft, mit Screenshot in der PR. Ändert die PR Texte, Labels oder Abläufe, die ein Maestro-Flow prüft: betroffene Flows lokal gelaufen (`e2e/README.md`), mit Ergebnis in der PR.
3. **Entscheidungen gedeckt:** Eine neue Abhängigkeit oder eine Änderung am Datenmodell braucht eine `Accepted`-ADR, die in der PR verlinkt ist. Sonst kein Auto-Merge.
4. **Reviews durch Subagents** (frischer Kontext, parallel, alle nur lesend). Fehlende Tests schreibt `qa-tester` vorher als eigenen Schritt, im Review meldet er nur Befunde.
   - `code-reviewer` bei jeder PR
   - `security-reviewer` bei Migrationen, RLS, Storage, Edge Function, Auth, Secrets und Konfiguration
   - `ux` bei Screens und Komponenten
   - `qa-tester` bei neuer Logik in `logic/` und neuen pgTAP-Tests

   Jeder Befund wird behoben oder in der PR mit Begründung abgelehnt. Sicherheitsbefunde werden nie abgelehnt, nur behoben oder an den Owner eskaliert.
5. **Größe:** Diff ≤ ~300 Zeilen ohne Lockfiles und generierte Dateien. Ist er größer, fragt der Orchestrator den Owner, statt automatisch zu mergen.
6. **Dokumentiert:** Die Abschnitte „Merge-Kriterien“ und „Für das Übergabegespräch“ der PR-Vorlage sind ausgefüllt. Beide lesen die gemergten PRs wöchentlich nach, damit sie den Code im Gespräch erklären können.

**Ausnahmen, die zusätzlich ein ausdrückliches Go eines Menschen brauchen** (einer von beiden reicht, auch der Mensch der Sitzung selbst, im Chat oder als Freigabe auf GitHub):
- Entscheidungen: `docs/adr/` und `docs/requirements.md`
- Regeln und Agent-Setup: `CLAUDE.md`, `.claude/`, `.github/`

Erst danach merged der Orchestrator, sofern die übrigen Kriterien erfüllt sind. Kommt nach dem Go noch ein Commit auf einen dieser Pfade, braucht es ein neues Go.

## Subagents (`.claude/agents/`)

| Agent | Einsatz |
|---|---|
| `backend` | Migrationen, RLS, Storage-Policies, Edge Function, Seeds, pgTAP |
| `mobile` | Screens, Hooks, `logic/`, Jest |
| `ux` | Review gegen Mockups, Material 3, Barrierefreiheit (nur lesend) |
| `qa-tester` | Testfälle, Jest-Randfälle, Maestro-Flows, Fehlerzustände |
| `security-reviewer` | RLS, Secrets, Berechtigungen, Datenfluss (nur lesend) |
| `code-reviewer` | Korrektheits-Review jeder PR mit dem Skill `code-review` (Stufe medium, nur lesend) |

Die Hauptsitzung ist der Orchestrator: Sie plant, delegiert, prüft und merged, implementiert aber nicht selbst. Rolle, Modellwahl pro Agent, Parallelität und Worktrees stehen in der folgenden Datei, die mit dieser Datei geladen wird:

@.claude/orchestrator.md

## Expo-Plugin

Das offizielle Expo-Plugin (`expo@claude-plugins-official`) wird über `.claude/settings.json` (`enabledPlugins`) für beide aktiviert (Skills `expo:*`, z. B. `expo-router`, `expo-data-fetching`, `expo-upgrade`). Nutzt es für aktuelle API-Details, Setup und SDK-Fragen. **Bei Widersprüchen gelten unsere ADRs.** Ein Beispiel: Das Plugin empfiehlt `@expo/ui` oder NativeTabs, wir nutzen react-native-paper (ADR 0004). Eine Abweichung davon wäre eine neue ADR.

Expo ändert sich mit jedem SDK. Doku immer versioniert lesen (`https://docs.expo.dev/versions/v58.0.0/`) statt aus dem Gedächtnis, Pakete immer mit `npx expo install`.

**Keine EAS-Dienste und nichts Kostenpflichtiges.** Kein EAS Build, Submit, Update, Workflows, Hosting, Observe, Cloud-Simulator oder Sandbox, auch nicht die entsprechenden `eas-*`-Skills und Plugin-Tools. Erlaubt sind nur die kostenlosen Teile: Dokumentation (`read_documentation`, `search_documentation`), die `expo-*`-Wissens-Skills und die lokale Expo CLI (`npx expo start`, `npx expo run:android`, `npx expo install`). Gebaut und getestet wird lokal auf Emulator bzw. Gerät.

## Android-CLI-Plugin

Das offizielle Plugin `android-cli@android-cli-plugin` (Google) ist wie das Expo-Plugin in `.claude/settings.json` eingetragen (Marketplace unter `extraKnownMarketplaces`, aktiviert unter `enabledPlugins`). Es bringt den Skill `android-cli` mit, der Claude und den Subagents `mobile`, `ux` und `qa-tester` die Befehle aus dem Abschnitt Emulator beibringt.

**Einrichten (einmal pro Rechner):**
1. Das `android`-Binary installieren. Das Plugin enthält nur den Skill, nicht das Tool. Linux x86-64: `curl -fsSL https://dl.google.com/android/cli/latest/linux_x86_64/install.sh | bash`, andere Plattformen siehe https://developer.android.com/tools/agents/android-cli
2. Prüfen: `android info` muss das SDK unter `~/Android/Sdk` finden, `android emulator list` muss `tankwart` und `tankwart-e2e` zeigen.
3. Claude Code im Repo starten und die Abfrage zur Installation des Marketplaces bzw. Plugins bestätigen. Falls keine kommt: `/plugin marketplace add android/android-cli-plugin` und `/plugin install android-cli@android-cli-plugin`.

**Nutzen:** `emulator`, `layout`, `screen`, `docs` (offizielle Android-Doku zu Berechtigungen, Standort, Kamera usw.) und `info`.
**Nicht nutzen:** `create`, `build`, `run`, `install` und `preview` (die zielen auf native Gradle- bzw. Compose-Projekte; bei uns baut `npm run android`). Ebenso `signals`, `auth`, `device remote` und `profiler` (Google-Konto bzw. Cloud, siehe keine kostenpflichtigen Dienste). `init`, `update`, `emulator create|remove`, `sdk install|update|remove`, `skills add` und die Installation des Binarys (`curl … | bash`) ändern die Umgebung, deshalb führt sie nur ein Mensch aus. Agents fragen stattdessen nach, auch wenn der Skill etwas anderes vorschlägt. Journey-Tests des Plugins ersetzen nicht die Maestro-Flows (ADR 0007).

## Lernmaterial des Dozenten

- https://docs.expo.dev/tutorial/introduction/
- https://react.dev/learn
- https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html
- https://reactnative.directory/
