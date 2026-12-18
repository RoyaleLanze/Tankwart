# 0024 – CSV-Export über den Teilen-Dialog (expo-sharing)

- **Status:** Accepted
- **Datum:** 2026-12-13
- **Entscheider:** @SealJonny

## Kontext

NICE 8 (#105): Die Betankungen sollen sich als CSV-Datei aus der App holen lassen, etwa für eine eigene Tabelle oder die Steuer. Das Mockup zeigt dafür ein Download-Icon im Monatsvergleich.

Bereits entschieden (@SealJonny, 13.12.2026):
- **Umfang:** alle Betankungen des aktiven Fahrzeugs, Knopf in der Kopfzeile des Monatsvergleichs (wie im Mockup).
- **Format nach App-Sprache:** Deutsch mit Semikolon und Dezimalkomma, damit die Datei in einem deutschen Excel direkt richtig aufgeht. Englisch mit Komma und Dezimalpunkt. Spaltennamen in der App-Sprache.

Offen war nur, wie die Datei das Gerät verlässt. `expo-file-system` ist schon installiert (lokale Belegfotos, ADR 0020), damit lässt sich die Datei schreiben.

### Was die aktuelle Doku sagt (geprüft am 13.12.2026)

- `expo-sharing` (SDK 58, empfohlene Version `~58.0.24`) ist ein offizielles Expo-Paket und in Expo Go enthalten. `shareAsync(url, { mimeType, dialogTitle })` öffnet den Android-Teilen-Dialog für eine lokale Datei. `isAvailableAsync()` meldet, ob Teilen möglich ist.
- Das Config-Plugin von `expo-sharing` braucht man nur, um Dateien **von anderen Apps zu empfangen**. Für das Teilen aus der App heraus ist kein Plugin und keine Berechtigung nötig.
- `expo-file-system` (neue API mit `File`, `Paths`) schreibt Text in eine Datei im Cache-Verzeichnis der App. Für das Speichern in einem vom Nutzer gewählten Ordner gibt es die Android-Dateiauswahl (Storage Access Framework).

## Optionen

1. **Teilen-Dialog:** CSV mit `expo-file-system` in `Paths.cache` schreiben, dann `expo-sharing` `shareAsync` mit `text/csv`.
   - Pro: Der Nutzer wählt selbst das Ziel (Mail, Drive, Dateien, Messenger). Das ist der übliche Weg auf Android. Wenig Code, keine Berechtigung.
   - Contra: eine neue native Abhängigkeit (einmal `npm run android`).
2. **Ordner wählen:** Mit `expo-file-system` über die Android-Dateiauswahl einen Ordner wählen lassen und die Datei dort speichern.
   - Pro: keine neue Abhängigkeit.
   - Contra: Die Datei liegt nur auf dem Gerät, Versenden ist ein zweiter Schritt in einer anderen App. Die Ordnerauswahl ist für viele Nutzer ungewohnt.
3. **Text teilen:** React Natives `Share` mit dem CSV-Inhalt als Text.
   - Pro: keine neue Abhängigkeit.
   - Contra: keine echte Datei. Mail- und Messenger-Apps fügen den Text in die Nachricht ein, Excel kann ihn nicht direkt öffnen.

## Entscheidung

Wir nehmen **Option 1**, weil sie mit einem offiziellen Expo-Paket genau das liefert, was man von „Exportieren“ erwartet: eine Datei, die der Nutzer dorthin schickt, wo er sie braucht.

```
npx expo install expo-sharing
```

Umsetzung:
- Die CSV entsteht in einer reinen Funktion in `src/features/refuelings/logic/` (Spalten, Trennzeichen, Dezimalzeichen, Escaping von Anführungszeichen und Trennzeichen in Tankstellennamen, Zeilenende `\r\n`). Sie bekommt Trennzeichen und Formatierung als Parameter, damit sie ohne i18n testbar bleibt. Deutsch bekommt am Anfang ein UTF-8-BOM, damit Excel Umlaute richtig liest.
- Schreiben und Teilen liegen in `api/` (einziger Ort mit Datei- und Geräte-IO), der Hook verbindet beides mit dem Screen und meldet Fehler verständlich (M15).
- Exportiert werden nur gespeicherte Betankungen. Noch nicht gesendete oder nicht gespeicherte Einträge (ADR 0023) gehören nicht in die Datei.
- Die Datei liegt im Cache und wird vor jedem Export überschrieben (fester Dateiname mit Fahrzeugname und Datum).

## Konsequenzen

- Eine neue native Abhängigkeit, ein neuer Build mit `npm run android` ist nötig.
- Die CSV-Logik ist rein und mit Jest testbar (Trennzeichen, Dezimalkomma, Escaping, leere Liste).
- Den Teilen-Dialog selbst testet kein Jest. Er wird auf dem Emulator geprüft.
- Im Übergabegespräch erklären: warum der Export nicht über Supabase läuft (die Daten liegen schon im Cache des Geräts), warum Semikolon im Deutschen (Komma ist dort das Dezimalzeichen) und warum Datei und Teilen in `api/` liegen.

## Nachtrag 18.12.2026: Ablage der Datei

Die Datei liegt nicht direkt im Cache, sondern im Unterordner `exports` des App-Caches. Der Name enthält Fahrzeugname und Datum, ein zweiter Export am selben Tag überschreibt die Datei. Weil sie Nutzerdaten enthält, wird der Ordner beim App-Start und beim Abmelden geleert, zusammen mit den lokalen Belegfotos (ADR 0020). Noch nicht gespeicherte Betankungen (wartend oder fehlgeschlagen, ADR 0023) kommen weiterhin nicht in die Datei.
