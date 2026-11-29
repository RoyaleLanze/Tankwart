# 0019 – Belegfoto vor dem Upload neu kodieren (expo-image-manipulator)

- **Status:** Accepted
- **Datum:** 2026-11-29
- **Entscheider:** @SealJonny, @RoyaleLanze

## Kontext

Belegfotos (M3, #13) nimmt die System-Kamera über `expo-image-picker` auf (ADR 0002). Der Security-Review von PR #166 hat gezeigt: Bei `quality < 1` kopiert der Picker auf Android alle EXIF-Daten in die komprimierte Datei, auch `GPSLatitude` und `GPSLongitude`. Hat die Kamera-App „Standort speichern“ an, landet die genaue Position des Nutzers dauerhaft im Bucket `receipts`. Das widerspricht M5 und dem Grundsatz der Datensparsamkeit, denn gespeichert wird nur die Tankstelle, nie die Position des Nutzers. Außerdem darf ein Foto höchstens 5 MiB groß sein (Bucket-Limit aus #152).

## Optionen

1. **expo-image-manipulator:** offizielles Expo-Paket. Es dekodiert das Bild und speichert es neu, dabei werden keine EXIF-Daten übernommen. Gleichzeitig kann es verkleinern, so ist das Größenlimit sicher eingehalten. Nachteil: eine neue Abhängigkeit.
2. **Eigene Funktion:** eine reine Funktion schneidet die EXIF-Segmente (APP1) aus dem JPEG. Keine Abhängigkeit, gut testbar. Aber es ist Eigenbau an einem Binärformat, und die Größe ist weiter nicht garantiert.
3. **Nichts tun, als Issue:** Die Datenschutzlücke bliebe offen.

## Entscheidung

Option 1, entschieden von @SealJonny am 29.11.2026 („Bibliothek vor Eigenbau“).

- Der Picker liefert das Original (`quality: 1`, keine zweite Kompression). Das ersetzt die Entscheidung `quality: 0.5` aus #13.
- Vor dem Upload verkleinert `expo-image-manipulator` das Bild auf höchstens 2048 px an der längsten Seite und speichert es als JPEG mit `compress: 0.6`.
- Hochgeladen wird nur die neu kodierte Datei.

## Konsequenzen

- Keine EXIF-Daten im Bucket, also auch keine GPS-Position. Das prüft ein Test auf dem Emulator (Objekt aus dem Storage laden, keine EXIF-Daten mit GPS-Tags).
- Ein Foto bleibt sicher unter 5 MiB, eine Meldung „zu groß“ ist praktisch nicht mehr nötig.
- Das Bild wird nur einmal verlustbehaftet komprimiert.
- Eine neue Abhängigkeit (per `npx expo install`). Der Aufruf liegt nur in `refuelings/api/`.
- Im Übergabegespräch erklären können: warum EXIF ein Datenschutzproblem ist und warum Neukodieren die Metadaten entfernt.
