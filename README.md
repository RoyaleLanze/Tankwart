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

## Anforderungen und Umsetzungsstand

Grundlage ist [`docs/requirements.md`](docs/requirements.md). Der Status beschreibt den Stand im Code auf `main`.

### Projektspezifische MUST-HAVEs

| Nr. | Thema                        | Status | Umsetzung                                                                                                                                                                                                                                                                                         |
| --- | ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Fahrzeuge verwalten          | ✅     | Anlegen, Bearbeiten und Löschen. Beim Löschen fragt die App nach und entfernt die Betankungen mit. Marke/Modell, Kennzeichen und Herstellerverbrauch sind optional. Ohne Fahrzeug startet die App im Onboarding.                                                                                  |
| M2  | Aktives Fahrzeug             | ✅     | Der Chip in der Kopfzeile wechselt das Fahrzeug. Die Wahl steht im Profil in der Datenbank. Statistik und Tankstellensuche nutzen dieses Fahrzeug und seinen Kraftstoff.                                                                                                                          |
| M3  | Betankung erfassen           | ✅     | Alle geforderten Felder inklusive „Vorherige Betankung nicht erfasst“, Notiz und Belegfoto mit der Kamera. Bearbeiten und Löschen im Detail. Von Liter, Preis und Betrag reichen zwei.                                                                                                            |
| M4  | Validierung                  | ✅     | Fehler stehen am Feld. Die Grenzen (0,50–4,00 €/L, Tankgröße × 1,1, Kilometerstand zwischen den Nachbarn und mindestens Anfangsstand, Warnung über 2.000 km, kein Datum in der Zukunft) stehen als Konstanten in `logic/`.                                                                        |
| M5  | Tankstellenvorschlag         | ✅     | „Nächste Tankstelle“ im Formular trägt die nächste Tankstelle im Umkreis von 2 km mit ihrem Preis ein. Die Suche startet erst auf Tipp, weil Tankerkönig Abfragen nur auf Nutzeraktion erlaubt. Ohne Standort oder Netz geht die Tankstelle als Freitext. Gespeichert wird nur die Tankstelle.    |
| M6  | Verlauf                      | ✅     | Nach Monat gruppiert, neueste zuerst, mit Anzahl sowie Liter- und Eurosumme pro Monat.                                                                                                                                                                                                            |
| M7  | Verbrauch (Volltank-Methode) | ✅     | Reine Funktion in `logic/` mit Jest-Tests. Die erste Vollbetankung ist nur Startpunkt, bei weniger als zwei steht ein Hinweis. Abschnitte mit fehlender Betankung zählen nicht.                                                                                                                   |
| M8  | Home                         | ✅     | Ausgaben des Monats mit Anzahl, Litern und Differenz zum Vormonat, darunter Ø-Verbrauch (12 Monate), Kilometer und Ø-Literpreis.                                                                                                                                                                  |
| M9  | Tankstellenliste             | ✅     | Suche am Standort oder an einem Ort bzw. einer PLZ, Sortierung nach Preis oder Entfernung, Umkreis 2/5/10/25 km (Standard 5). Mit Öffnungsstatus, Abrufzeit und Quellenangabe. Abgefragt wird nur auf Tipp.                                                                                       |
| M10 | Günstigste Tankstelle        | ✅     | Die günstigste geöffnete Tankstelle ist hervorgehoben, mit der Ersparnis gegenüber der nächsten für 80 % der Tankgröße.                                                                                                                                                                           |
| M11 | Tankstellen-Detail           | ✅     | Preise aller drei Sorten und Öffnungszeiten. „Hier tanken“ öffnet das Betankungsformular mit Tankstelle und Preis.                                                                                                                                                                                |
| M12 | Jahresdiagramm               | ✅     | Ein Balken pro Monat, umschaltbar zwischen km, Ausgaben, Ø-Literpreis und Verbrauch. Höchster und niedrigster Monat sind markiert, Auswahl eines Monats zeigt seine Werte. Summe, Durchschnitt und Jahr wählbar.                                                                                  |
| M13 | Monatsvergleich              | ✅     | Zwei wählbare Monate (Standard: laufender gegen Vormonat) mit allen sechs Kennzahlen, Differenz und Ersparnis. Betankungen unter dem Ø-Literpreis ihres Monats sind im Verlauf als „Schnäppchen“ markiert.                                                                                        |
| M14 | Konto                        | ✅     | Registrierung, Anmeldung und Abmelden mit E-Mail und Passwort. Die Sitzung bleibt nach einem Neustart erhalten. RLS auf allen Tabellen, mit pgTAP-Tests für zwei Nutzer geprüft.                                                                                                                  |
| M15 | Robustheit                   | ✅     | Ohne Standortfreigabe: Erklärung, Ortssuche und Weg in die Einstellungen. Bei Netz- oder Preis-API-Fehlern: Meldung mit „Erneut versuchen“, sonst die zuletzt geladenen Preise mit Abrufzeit. Ein Entwurf übersteht Hintergrund und Neustart, ein fehlgeschlagenes Speichern behält die Eingaben. |

### Allgemeine MUST-HAVEs

| Vorgabe                               | Status | Umsetzung                                                                                                                                         |
| ------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile-First, UI/UX, Barrierefreiheit | ✅     | Material Design 3 (react-native-paper), Touch-Ziele ab 48 dp, Kontrast ab 4,5:1, Farbe nie allein als Bedeutungsträger.                           |
| Cloud-Speicherung                     | ✅     | Fahrzeuge, Betankungen und Profil in Postgres, Belegfotos in Supabase Storage.                                                                    |
| Benutzerkonto und Zugriffsschutz      | ✅     | Supabase Auth, RLS auf allen Tabellen, Storage-Policy pro Nutzerordner.                                                                           |
| Native Gerätefunktion                 | ✅     | Standort (Tankstellensuche und -vorschlag) und Kamera (Belegfoto), jeweils mit Umgang bei verweigerter Berechtigung.                              |
| Fehlerbehandlung und Zustände         | ✅     | Lade-, Leer- und Fehlerzustand je Screen, Entwurf bleibt erhalten, Hochformat fest.                                                               |
| Automatisierte Tests                  | ✅     | Jest (Logik und Komponenten), pgTAP (RLS), Deno (Edge Functions), Maestro (E2E).                                                                  |
| Codequalität und Architektur          | ✅     | Schichten UI → Hooks → API → Supabase, reine Logik getrennt, Entscheidungen als ADR in `docs/adr/`.                                               |
| Reproduzierbares Backend              | ✅     | Migrationen, Seed-Dateien mit zwei Testnutzern und rund 12 Monaten Betankungen, Edge Function mit Mock-Modus. Die Schritte stehen unten im Setup. |
| Git und KI-Reflexion                  | ✅     | Beide Mitglieder committen regelmäßig. Die KI-Reflexion steht unten, mit einem Beispiel pro Person samt Commits.                                  |

### NICE-TO-HAVEs

Alle Punkte sind umgesetzt, Einschränkungen stehen beim jeweiligen Punkt. Details, Entscheidungen und Einstiegspunkte im Code stehen in [`docs/nice-to-haves.md`](docs/nice-to-haves.md).

- Ersparnis inklusive Umweg: Die Tankstellenliste kann Anfahrt und Verbrauch einrechnen und nach Ersparnis sortieren. Tankmenge und der Schalter „Umweg einrechnen“ liegen im Filter „Tankmenge“, das Detail schlüsselt die Kosten auf.
- Englische Oberfläche: Die App folgt der Gerätesprache (Deutsch oder Englisch).
- Dunkelmodus: Helles und dunkles Theme folgen der Systemeinstellung.
- Verbrauchs-Trend und Bestwert: Im Verlauf und im Detail einer Betankung zeigt ein Pfeil mit Text, ob der Verbrauch besser oder schlechter als der Schnitt war. Das sparsamste Intervall hat ein Badge.
- Reichweite: Home zeigt die ungefähre Reichweite einer vollen Tankfüllung.
- Letzte Tankstellen: Im Betankungsformular stehen die zuletzt genutzten Tankstellen als Schnellauswahl bereit.
- Route und Preisabstand: „Route“ im Tankstellen-Detail öffnet die Karten-App. In der Liste steht bei jeder teureren Tankstelle der Abstand zum günstigsten geöffneten Preis.
- Offline erfassen: Betankungen lassen sich ohne Netz speichern und werden später automatisch gesendet. Bearbeiten, Löschen und Belegfotos brauchen weiter Netz.
- Verbrauch gegen Herstellerangabe: Home zeigt unter den Kacheln, wie weit der Ø-Verbrauch von der Herstellerangabe abweicht, sofern sie beim Fahrzeug eingetragen ist.
- Verlaufsfilter: Der Verlauf lässt sich nach Tankstelle und Zeitraum filtern.
- CSV-Export: Im Monatsvergleich (Statistik, „Monate vergleichen“) teilt das Symbol oben rechts alle Betankungen des aktiven Fahrzeugs als CSV-Datei.
- Abfragelimit für die Preis-API: Die Edge Function begrenzt echte Tankerkönig-Abfragen pro Nutzer und insgesamt und liefert bei Erreichen des Limits ältere Preise aus dem Cache.
- Kein doppeltes Speichern: Die App vergibt die ID einer Betankung selbst, ein wiederholtes Senden legt keinen zweiten Eintrag an.
- Ortssuche ohne externen Dienst: Die Liste deutscher Orte und Postleitzahlen liegt in der App, die Suche funktioniert auch ohne Netz.

## Bedienung

Hinweise zu Abläufen, die man nicht auf den ersten Blick sieht:

- **Fahrzeug wechseln:** Der Chip links in der Kopfzeile der vier Hauptseiten öffnet das Fahrzeugmenü. Die Wahl gilt für Home, Verlauf, Statistik und Tankstellensuche.
- **Betankung erfassen:** Der Knopf „Betankung erfassen“ öffnet das Formular. Ein angefangenes Formular wird als Entwurf gespeichert und beim nächsten Öffnen wiederhergestellt.
- **Zwei von drei Feldern:** Von Liter, Literpreis und Gesamtbetrag genügen zwei Werte, der dritte wird berechnet und als „berechnet“ gekennzeichnet. Beim Bearbeiten lässt sich ein Wert neu berechnen, indem man ihn leert.
- **Vollgetankt oder Teilbetankung:** Der Verbrauch nach der Volltank-Methode entsteht zwischen zwei Vollbetankungen. Die erste Vollbetankung ist nur Startpunkt, deshalb erscheint ein Verbrauch erst ab der zweiten. Liter einer Teilbetankung zählen zur nächsten Vollbetankung.
- **Vorherige Betankung nicht erfasst:** Wer eine Betankung vergessen hat, setzt diesen Schalter. Der Abschnitt zählt dann nicht für den Verbrauch. Bei mehr als 2.000 km seit der letzten Betankung weist das Formular darauf hin.
- **Nächste Tankstelle:** Die Schaltfläche am Feld „Tankstelle“ sucht per Standort die nächste Tankstelle im Umkreis von 2 km. Der Preis wird nur übernommen, wenn er höchstens 5 Minuten alt ist. Tankstelle und Preis lassen sich danach ändern.
- **Tankstellen suchen:** Die Preise werden erst nach „Meinen Standort verwenden“ bzw. der Ortssuche geladen, nie von selbst. Sortierung, Kraftstoff und Umkreis stehen als Filter über der Liste. Die günstigste geöffnete Tankstelle ist markiert.
- **Hier tanken:** Im Tankstellen-Detail öffnet der Knopf das Betankungsformular mit Tankstelle und Preis des eigenen Kraftstoffs.
- **Ohne Netz speichern:** Eine neue Betankung wird auch offline gespeichert. Sie steht mit dem Hinweis „Noch nicht gesendet“ im Verlauf und geht automatisch raus, sobald wieder Netz da ist. Lehnt der Server sie ab, steht dort „Nicht gespeichert“, und sie lässt sich korrigieren oder verwerfen.
- **Verlaufsfilter:** Über der Liste im Verlauf filtern zwei Auswahlfelder nach Tankstelle und Zeitraum (3 Monate, 12 Monate, gesamter Zeitraum). Passt nichts mehr, bietet die Liste „Filter zurücksetzen“ an.
- **Monatsvergleich und CSV:** In der Statistik führt „Monate vergleichen“ zum Vergleich. Dort teilt das Symbol in der Kopfzeile alle Betankungen des aktiven Fahrzeugs als CSV-Datei.
- **Konto löschen:** Einstellungen (Zahnrad in der Kopfzeile), Bereich „Konto“, „Konto löschen“. Das entfernt das Konto mit allen Fahrzeugen, Betankungen und Belegfotos endgültig.

## Setup

### Voraussetzungen

- Node.js 24, Docker (für die lokale Supabase-Instanz)
- Android Studio mit Emulator bzw. ein Android-Gerät mit USB-Debugging

### Plattform und getestete Geräte

Tankwart läuft auf Android ab Version 7.0 (API 24). Das ist die Mindestversion, die Expo SDK 58 und React Native 0.88 vorgeben. Die App ist auf einem Emulator (Pixel 8, Android 16, API 36) und auf einem echten Gerät (Samsung Galaxy S22 Ultra, Android 16) getestet. Das Abgabe-APK lief dort gegen das Cloud-Backend. Weitere Geräte und Android-Versionen haben wir nicht geprüft.

iOS wird nicht unterstützt. Die App ist nur für Android konfiguriert und gebaut, und ohne Mac können wir sie unter iOS weder bauen noch testen.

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

| E-Mail                    | Passwort         | Fahrzeuge                     |
| ------------------------- | ---------------- | ----------------------------- |
| `nutzer-a@tankwart.local` | `tankwart-lokal` | Golf (E10, aktiv), Corsa (E5) |
| `nutzer-b@tankwart.local` | `tankwart-lokal` | Passat (Diesel)               |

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

Die App läuft auch mit einem eigenen Supabase-Projekt, ohne Zugriff auf unseres. Schema, RLS, Storage, Edge Functions, Auth-Einstellungen, Seed-Daten und die Umstellung der App stehen Schritt für Schritt in [`docs/own-backend.md`](docs/own-backend.md).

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

### E2E-Tests (Maestro)

Die Flows in `e2e/` steuern die App als Release-Build auf einem Emulator gegen das lokale Supabase. Jeder Flow legt ein neues Konto an, die Seed-Daten bleiben unberührt.

Voraussetzungen:

- Maestro CLI (getestet mit 2.13.0), `~/.maestro/bin` im `PATH`
- Android-SDK mit `adb` und ein Emulator namens `tankwart-e2e` (Pixel 8, Android 16), dessen Systemsprache Deutsch ist. Die Flows prüfen deutsche Texte.
- Docker für das lokale Supabase
- `.env` mit `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321` und dem lokalen Key (siehe `.env.example`)
- `supabase/functions/.env` mit `PRICES_MOCK=true`: `cp supabase/functions/.env.example supabase/functions/.env`

Ein Aufruf baut die App, installiert sie und führt die Flows aus:

```bash
scripts/e2e.sh                  # bauen und alle Flows
scripts/e2e.sh 02 06            # nur diese Flows
scripts/e2e.sh --no-build 07    # vorhandene APK installieren statt bauen
```

Unter Linux und WSL läuft `scripts/e2e.sh`, unter Windows `scripts\e2e.ps1 [-NoBuild] [Flows]`. Das Skript startet Supabase und den Emulator, falls sie nicht laufen, setzt den Standort und zeigt am Ende Ergebnis und Dauer pro Flow. Bei einem Fehler ist der Exit-Code ungleich 0. Der manuelle Ablauf und bekannte Stolpersteine stehen in [`e2e/README.md`](e2e/README.md).

| Flow                                  | Prüft                                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `01-register.yaml`                    | Konto registrieren und erstes Fahrzeug anlegen.                                                                    |
| `02-refueling-suggested-station.yaml` | Betankung mit vorgeschlagener Tankstelle erfassen, der dritte Betrag wird berechnet, der Eintrag steht im Verlauf. |
| `03-invalid-input.yaml`               | Ein Literpreis unter 0,50 €/L wird am Feld abgelehnt, nichts wird gespeichert.                                     |
| `04-stats.yaml`                       | Zwei Betankungen mit bekannten Werten, Kennzahlen und Jahresdiagramm der Statistik stimmen.                        |
| `05-station-search.yaml`              | Tankstellensuche, günstigste geöffnete Tankstelle, Umschalten des Kraftstoffs, Detail und „Hier tanken“.           |
| `06-draft-survives-restart.yaml`      | Ein halb ausgefülltes Formular kommt nach dem Beenden der App zurück.                                              |
| `07-location-denied.yaml`             | Standortfreigabe verweigert: Erklärung, Weg in die Einstellungen, Ortssuche und Tankstelle von Hand.               |
| `08-refueling-detail.yaml`            | Betankung im Verlauf öffnen, bearbeiten und löschen.                                                               |

### E2E-Build (Release gegen lokales Supabase)

Ein Release-Build blockiert unverschlüsseltes HTTP, das lokale Supabase (`http://10.0.2.2:54321`) hat aber kein TLS. Nur bei exakt `E2E=1` setzt `app.config.ts` deshalb `usesCleartextTraffic` im Manifest, bei jedem anderen Wert entfernt es das Flag. Voraussetzung: `.env` zeigt auf `10.0.2.2:54321`, Supabase läuft, Metro nicht. `E2E` nie in `.env` oder per `export` setzen, nur vor dem jeweiligen Befehl. Alle Befehle laufen im Repo-Root:

```bash
E2E=1 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)
adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk
```

### Abgabe-Build und Prüfung

Danach aufräumen und den Abgabe-Build ohne Flag bauen. Vorher `.env` auf unser Cloud-Projekt setzen, denn die Werte werden beim Bundle-Bau eingebrannt. URL und Publishable Key liegen dafür in `.env.cloud`. Beide Werte sind öffentlich und deshalb versioniert:

```bash
cp .env.cloud .env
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

**Jonathan Fritsch:** Nach dem Abschluss-Review hat Claude zwei Korrekturen gebaut. Die erste sollte einen Request-Timeout auch über das Lesen des Antwort-Bodys laufen lassen (`a18c78e`). Die zweite sollte eine Offline-Betankung, die vom gespeicherten Datensatz abweicht, als fehlgeschlagen stehen lassen (`803a1c9`). Jest war grün. Ein zweiter, unabhängiger Review zeigte aber, dass beide Änderungen nichts bewirken. Das `fetch` von React Native wird erst fertig, wenn der ganze Body da ist, die Änderung ließ nur 30-Sekunden-Timer liegen. Der abweichende Eintrag war nie sichtbar, wurde aber kurz als „nicht gesendet“ mitgezählt. Ich habe beide Commits zurückgenommen (`1dc06ee`, `741b05c`). Die Lehre daraus: Auch ein KI-Review kann falschliegen, und „Tests grün“ heißt nicht „wirkt“.

**Julius Faro Scheuermann:** Für die Ortssuche sollte ein Zusatz in Klammern wie „Halle (Saale)“ funktionieren. Claudes Vorgabe war, einen zweiten Suchversuch ohne Klammerzusatz nur bei leerem Ergebnis zu starten (`41a36bf`). Mit der kleinen Testliste war alles grün. Erst der Test mit den echten GeoNames-Daten zeigte, dass der zweite Versuch nie lief, weil immer irgendein schwacher Treffer gefunden wird. Die nächste Korrektur verschlechterte 24 von 482 geprüften Eingaben, das zeigte erst ein Vergleich aller Eingaben gegen `main`. Am Ende entscheidet der Rang des besten Treffers über den zweiten Versuch (`adaddfb`), mit 0 Verlusten gegenüber `main`. Die Lehre daraus: Kleine Beispieldaten reichen nicht, man muss gegen echte Daten und den alten Stand vergleichen.

Preisdaten: [Tankerkönig.de](https://www.tankerkoenig.de) / MTS-K, Lizenz CC BY 4.0.
