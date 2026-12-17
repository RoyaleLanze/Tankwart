# Umgesetzte NICE-TO-HAVEs

Dieses Dokument zeigt, was Tankwart über die MUST-HAVEs M1–M15 (`docs/requirements.md`) hinaus kann. Aufgeführt sind nur Erweiterungen mit eigenem Mehraufwand, also eigene Logik, eine eigene Architekturentscheidung oder neue Infrastruktur. Reine Verbesserungen an der Oberfläche fehlen bewusst. Zu jedem Punkt ist die zugehörige Entscheidung (ADR in `docs/adr/`) und die Stelle im Code genannt, an der man mit dem Lesen anfängt.

## Funktionen

### 1. Ersparnis inklusive Umweg

M10 vergleicht nur Literpreise. Wer für 3 Cent weniger 8 km weiter fährt, spart aber unter Umständen gar nichts. Deshalb rechnet die App die Anfahrt mit ein:

- Umweg in Litern = 2 × Entfernung × 1,3 (Faustregel Straße zu Luftlinie) × Ø-Verbrauch der letzten 12 Monate, ersatzweise die Herstellerangabe.
- Kosten pro Tankstelle = Literpreis × (Tankmenge + Umweg-Liter). Hervorgehoben wird die geöffnete Tankstelle mit den geringsten Kosten, sie heißt dann „Günstigste inkl. Umweg“.
- Zusätzliche Sortierung „Ersparnis“, wählbare Tankmenge (25/50/80/100 % der Tankgröße, Standard 80 % wie in M10) und ein Schalter „Umweg einrechnen“. Beide Einstellungen speichert das Gerät.
- Das Tankstellen-Detail schlüsselt die Kosten in Tanken, Anfahrt und Gesamt auf.

ADR 0022 · Code: `src/features/stations/logic/stationCost.ts`, `cheapestStation.ts`, `detailCosts.ts`, `savingsSettings.ts`

### 2. Englische Oberfläche nach Gerätesprache

Die App gibt es auf Deutsch und Englisch. Sie nimmt die erste Gerätesprache, die sie kennt, sonst Deutsch. Kein Text der Oberfläche steht fest im Code: Alle Texte liegen als Schlüssel in `src/locales/` (i18next), und die Schlüssel sind typisiert. Ein falscher Schlüssel und eine fehlende Übersetzung sind deshalb Typfehler. Zahlen, Beträge und Datum werden passend zur Sprache formatiert, im Englischen britisch (Tag vor Monat, 24-Stunden-Uhr, € hinter dem Betrag), weil die App nur Tankstellen in Deutschland kennt. Fehler aus der Logik bleiben Codes (ADR 0014), erst die Oberfläche übersetzt sie in Text.

ADR 0016 · Code: `src/lib/i18n.ts`, `src/lib/language.ts`, `src/locales/de.ts`, `en.ts`

### 3. Dunkelmodus

Die App hat ein helles und ein dunkles Theme und folgt der Systemeinstellung. Beide entstehen aus denselben Design-Tokens (`docs/design/tokens.json`), keine Farbe ist fest verdrahtet. Textfarben werden in beiden Varianten so eingesetzt, dass ein Kontrast von 4,5:1 erreicht wird (Regeln in ADR 0013).

ADR 0013 · Code: `src/lib/theme.ts`

### 4. Verbrauchs-Trend und Bestwert

Im Verlauf und im Detail einer Betankung steht, ob der Verbrauch dieses Intervalls besser oder schlechter als der Durchschnitt des Fahrzeugs war, als Pfeil und als Text (nicht nur über Farbe). Das sparsamste Intervall bekommt ein Badge. Grundlage ist die Volltank-Methode aus M7.

Code: `src/features/refuelings/logic/consumptionTrend.ts`

### 5. Reichweite einer vollen Tankfüllung

Home zeigt, wie weit das aktive Fahrzeug mit vollem Tank ungefähr kommt: Tankgröße ÷ Ø-Verbrauch der letzten 12 Monate, auf 10 km gerundet. Eine Restreichweite („noch 120 km“) zeigt die App bewusst nicht, denn den Kilometerstand kennt sie nur beim Tanken.

Code: `src/features/stats/logic/fullTankRange.ts`

### 6. Letzte Tankstellen als Schnellauswahl

Im Betankungsformular stehen die Tankstellen der letzten Betankungen als Auswahl bereit. Das hilft vor allem ohne Standort oder Netz, wenn M5 keinen Vorschlag liefern kann. Die Daten kommen aus dem vorhandenen Cache, es gibt keine zusätzliche Abfrage.

Code: `src/features/refuelings/logic/recentStations.ts`

### 7. Navigation und Preisabstand

- „Route“ im Tankstellen-Detail startet die Karten-App des Geräts mit der Route (über eine `geo:`-URL, ohne zusätzliche Bibliothek).
- Jede teurere geöffnete Tankstelle zeigt den Abstand zum günstigsten geöffneten Preis („+4 ct“).

Code: `src/features/stations/logic/routeUrl.ts`, `priceGap.ts`

### 8. Betankungen offline erfassen

Eine neue Betankung lässt sich auch ohne Netz speichern. Sie steht sofort im Verlauf (mit dem Hinweis „Noch nicht gesendet“), zählt in Home und Statistik mit und wird automatisch gesendet, sobald wieder Netz da ist, auch nach einem Neustart der App.

- Der Weg sind die Bordmittel von TanStack Query: Die wartende Betankung ist eine pausierte Mutation, die mit Fahrzeugen und Betankungen in SQLite gespeichert wird. Es gibt keine zweite lokale Datenbank, der Query-Cache bleibt die einzige Quelle.
- Die Anzeige leitet wartende Einträge aus den Mutationen ab, statt sie in die Liste zu kopieren. So kann derselbe Eintrag nie doppelt erscheinen.
- Lehnt der Server einen Eintrag ab (z. B. doppelter Kilometerstand), bleibt er als „Nicht gespeichert“ sichtbar und lässt sich korrigieren oder verwerfen. Scheitert das Senden nur am Netz oder an einer abgelaufenen Anmeldung, lässt er sich auch erneut senden. Ein nicht gespeicherter Eintrag zählt in keiner Summe.
- Eine wartende Betankung gehört zu einem Konto. Beim Abmelden warnt die App, dass ungesendete Einträge verloren gehen, und unter einem anderen Konto wird nichts gesendet.
- Bearbeiten, Löschen und Belegfotos brauchen weiter Netz und sagen das verständlich.

ADR 0023 · Code: `src/lib/queryPersister.ts`, `src/lib/onlineManager.ts`, `src/features/refuelings/logic/mergePending.ts`, `failedActions.ts`

### 9. Verbrauch gegen Herstellerangabe

Ist beim Fahrzeug ein Herstellerverbrauch eingetragen, zeigt Home in einer eigenen Zeile unter den Kennzahl-Kacheln den Abstand des Ø-Verbrauchs der letzten 12 Monate, z. B. „↑ Ø-Verbrauch 0,6 L/100 km über Herstellerangabe“, als Pfeil und Text. Stimmen beide überein, steht dort „Ø-Verbrauch entspricht der Herstellerangabe“. Abweichungen bis 0,1 L/100 km gelten als gleich. Die Differenz wird vor dem Vergleich auf ganze Milliliter gerundet, damit an der Grenze keine Rechenungenauigkeit entscheidet.

Code: `src/features/stats/logic/manufacturerComparison.ts`

### 10. Filter im Verlauf

Der Verlauf lässt sich nach Tankstelle und Zeitraum (3 Monate, 12 Monate, gesamter Zeitraum) filtern, nur im Gerät und ohne zusätzliche Abfrage. Gefiltert werden die fertig berechneten Monatsabschnitte, nicht die Liste davor: Der Verbrauch hängt nach der Volltank-Methode an der vorigen Volltankung, eine vorher gefilterte Liste würde ihn verfälschen. Die Monatssummen gelten dann für die gezeigten Einträge.

Code: `src/features/refuelings/logic/historyFilter.ts`, `src/features/refuelings/hooks/useHistoryFilters.ts`

### 11. CSV-Export

Im Monatsvergleich exportiert ein Knopf, sobald es mindestens eine gespeicherte Betankung gibt, alle gespeicherten Betankungen des aktiven Fahrzeugs als CSV-Datei und öffnet den Teilen-Dialog von Android (Mail, Drive, Dateien …). Die Daten kommen aus dem vorhandenen Cache, es gibt keine zusätzliche Abfrage.

- Format nach App-Sprache: Deutsch mit Semikolon, Dezimalkomma und UTF-8-BOM, damit die Datei in einem deutschen Excel mit Umlauten richtig aufgeht. Englisch mit Komma und Dezimalpunkt. Datum als ISO (`2026-12-13`), älteste Betankung zuerst.
- Beträge werden aus den gespeicherten Ganzzahlen ohne Kommazahl-Rechnung gebildet, es gibt also keine Rundungsfehler.
- Tankstellenname und Adresse sind Freitext. Beginnt eine Zelle mit `=`, `+`, `-`, `@`, einem Tabulator oder Zeilenumbruch, setzt die App ein `'` davor, damit Excel sie nicht als Formel ausführt (CSV-Injection).
- Noch nicht gesendete oder nicht gespeicherte Offline-Einträge kommen nicht in die Datei. Die Datei liegt in einem eigenen Ordner im Cache, der beim Abmelden und beim App-Start gelöscht wird.

ADR 0024 · Code: `src/features/refuelings/logic/csv.ts`, `src/features/refuelings/api/csvShare.ts`

## Technische Erweiterungen

Diese Punkte sieht man in der App nicht direkt. Sie machen sie sicherer und unabhängiger von externen Diensten.

### 12. Abfragelimit für die Preis-API

Die App fragt Tankerkönig nie selbst an, sondern über die Edge Function `prices`, die Ergebnisse 5 Minuten lang zwischenspeichert (ADR 0005). Darüber hinaus sind echte Abfragen auf 10 pro Minute und Nutzer und auf 10 pro Minute insgesamt begrenzt. Ist das Limit erreicht, liefert die Function bis zu einer Stunde alte Preise aus dem Cache, falls für den Ort ein Eintrag vorliegt, sonst eine Meldung mit Wartezeit. Das schützt den gemeinsamen API-Key, auch wenn jemand die Liste ständig neu lädt oder viele Konten gleichzeitig suchen.

ADR 0015 · Code: `supabase/functions/prices/handler.ts`, Tests in `prices_test.ts`

### 13. Kein doppeltes Speichern

Die ID einer neuen Betankung erzeugt das Gerät (`expo-crypto`), nicht die Datenbank. Bricht die Verbindung nach dem Senden ab und wiederholt man das Speichern, erkennt die App den schon angelegten Eintrag an derselben ID und legt keinen zweiten an.

ADR 0017 · Code: `src/lib/id.ts`, `src/features/refuelings/logic/retryDecision.ts`

### 14. Ortssuche ohne externen Dienst

Die Ortssuche selbst verlangen M9 und M15. Statt eines Online-Geocoders liegt die GeoNames-Liste der deutschen Postleitzahlen und Orte (CC BY 4.0) in der App. Die Suche funktioniert deshalb auch ohne Netz, kostet nichts und gibt keine Suchbegriffe an Dritte weiter. Mehrdeutige Ortsnamen erscheinen als Auswahl mit Bundesland.

ADR 0018 · Code: `scripts/build-places.mjs`, `src/features/stations/logic/placeSearch.ts`
