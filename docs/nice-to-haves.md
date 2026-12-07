# Umgesetzte NICE-TO-HAVEs

Diese Datei zeigt, was Tankwart über die MUST-HAVEs M1–M15 aus `docs/requirements.md` hinaus kann. Aufgenommen sind nur Funktionen mit spürbarem Mehraufwand (eigene Logik, ADR oder neue Infrastruktur), keine reinen Verbesserungen an der Oberfläche. Zu jedem Punkt stehen das Issue, die Entscheidung (ADR) und die Stelle im Code, an der man mit dem Lesen anfängt.

Die Liste wird ergänzt, sobald ein weiteres NICE-TO-HAVE gemergt ist.

## Funktionen

### 1. Ersparnis inklusive Umweg

M10 vergleicht nur Literpreise. Wer für 3 Cent weniger 8 km weiter fährt, spart aber unter Umständen gar nichts. Deshalb rechnet die App die Anfahrt mit ein:

- Umweg in Litern = 2 × Entfernung × 1,3 (Faustregel Straße zu Luftlinie) × Ø-Verbrauch der letzten 12 Monate, ersatzweise die Herstellerangabe.
- Kosten pro Tankstelle = Literpreis × (Tankmenge + Umweg-Liter). Hervorgehoben wird die geöffnete Tankstelle mit den geringsten Kosten, sie heißt dann „Günstigste inkl. Umweg“.
- Neue Sortierung „Ersparnis“, wählbare Tankmenge (25/50/80/100 % der Tankgröße, Standard 80 % wie in M10), Schalter „Umweg einrechnen“. Beides wird auf dem Gerät gespeichert.
- Das Tankstellen-Detail schlüsselt die Kosten in Tanken, Anfahrt und Gesamt auf.

Issue #100 · ADR 0022 · Code: `src/features/stations/logic/stationCost.ts`, `cheapestStation.ts`, `detailCosts.ts`, `savingsSettings.ts`

### 2. Mehrsprachigkeit (Fundament)

Alle Texte der Oberfläche stehen nicht im Code, sondern als typisierte Schlüssel in `src/locales/` (i18next). Ein falscher Schlüssel ist ein Typfehler. Die App wählt die erste unterstützte Gerätesprache und formatiert Zahlen, Beträge und Datum passend dazu. Bisher gibt es nur Deutsch. Fehler aus der Logik bleiben Codes (ADR 0014), erst die Oberfläche übersetzt sie.

Die englischen Texte kommen mit #59, danach ist dieser Punkt vollständig.

Issue #97 · ADR 0016 · Code: `src/lib/i18n.ts`, `src/lib/language.ts`, `src/locales/de.ts`

### 3. Dunkelmodus

Die App hat ein helles und ein dunkles Theme und folgt der Systemeinstellung. Beide entstehen aus denselben Design-Tokens (`docs/design/tokens.json`), keine Farbe ist fest verdrahtet. Die Textfarben sind in beiden Varianten auf einen Kontrast von 4,5:1 ausgelegt (Regeln und Ausnahmen in ADR 0013).

ADR 0013 · Code: `src/lib/theme.ts`

### 4. Verbrauchs-Trend und Bestwert

Im Verlauf und im Detail einer Betankung steht, ob der Verbrauch dieses Intervalls besser oder schlechter als der Durchschnitt des Fahrzeugs war, als Pfeil und als Text (nicht nur über Farbe). Das beste Intervall bekommt ein Badge. Grundlage ist die Volltank-Methode aus M7.

Issue #298 · Code: `src/features/refuelings/logic/consumptionTrend.ts`

### 5. Reichweite einer vollen Tankfüllung

Home zeigt, wie weit das aktive Fahrzeug mit vollem Tank ungefähr kommt: Tankgröße ÷ Ø-Verbrauch der letzten 12 Monate, auf 10 km gerundet. Eine Restreichweite („noch 120 km“) zeigen wir bewusst nicht, denn den Kilometerstand kennt die App nur beim Tanken.

Issue #299 · Code: `src/features/stats/logic/fullTankRange.ts`

### 6. Letzte Tankstellen als Schnellauswahl

Im Betankungsformular stehen die Tankstellen der letzten Betankungen als Auswahl bereit. Das hilft vor allem ohne Standort oder Netz, wenn M5 keinen Vorschlag liefern kann. Die Daten kommen aus dem vorhandenen Cache, es gibt keine zusätzliche Abfrage.

Issue #300 · Code: `src/features/refuelings/logic/recentStations.ts`

### 7. Navigation und Preisabstand

- „In Karten öffnen“ im Tankstellen-Detail startet die Karten-App des Geräts mit der Route (über eine `geo:`-URL, ohne neue Abhängigkeit).
- Jede teurere geöffnete Tankstelle zeigt den Abstand zum günstigsten geöffneten Preis („+4 ct“).

Issue #102 (Teil 1 und 2) · Code: `src/features/stations/logic/routeUrl.ts`, `priceGap.ts`

## Technische Extras

Diese Punkte sieht man in der App nicht direkt. Sie machen sie aber sicherer oder unabhängiger von externen Diensten.

### 8. Abfragelimit für die Preis-API

Die App fragt Tankerkönig nie selbst an, sondern über die Edge Function `prices`, die Ergebnisse 5 Minuten lang zwischenspeichert (ADR 0005, das gehört zur Pflicht). Zusätzlich sind echte Abfragen auf 10 pro Minute und Nutzer und auf 10 pro Minute insgesamt begrenzt. Ist das Limit erreicht, liefert die Function bis zu einer Stunde alte Preise aus dem Cache, falls für den Ort ein Eintrag vorliegt, sonst eine Meldung mit Wartezeit. Das schützt den gemeinsamen API-Key, auch wenn jemand die Liste ständig neu lädt oder viele Konten gleichzeitig suchen.

Issues #75, #278 · ADR 0015 · Code: `supabase/functions/prices/handler.ts`, Tests in `prices_test.ts`

### 9. Kein doppeltes Speichern

Die ID einer neuen Betankung erzeugt das Gerät (`expo-crypto`), nicht die Datenbank. Bricht die Verbindung nach dem Senden ab und wiederholt man das Speichern, erkennt die App den schon angelegten Eintrag an derselben ID und legt keinen zweiten an. Darauf soll die Offline-Erfassung (#107, ADR 0023) aufbauen.

ADR 0017 · Code: `src/lib/id.ts`, `src/features/refuelings/logic/retryDecision.ts`

### 10. Ortssuche ohne externen Dienst

Die Ortssuche selbst verlangen M9 und M15. Statt eines Online-Geocoders liegt die GeoNames-Liste der deutschen Postleitzahlen und Orte (CC BY 4.0) in der App. Die Suche funktioniert deshalb auch ohne Netz, kostet nichts und gibt keine Suchbegriffe an Dritte weiter. Mehrdeutige Ortsnamen erscheinen als Auswahl mit Bundesland.

Issue #16 · ADR 0018 · Code: `scripts/build-places.mjs`, `src/features/stations/logic/placeSearch.ts`
