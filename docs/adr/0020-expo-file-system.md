# 0020 – expo-file-system zum Löschen lokaler Belegfotos

- **Status:** Accepted
- **Datum:** 2026-12-03
- **Entscheider:** @RoyaleLanze

## Kontext

Beim Beleg-Foto (M3) liegen lokale Dateien im App-Cache: das Original der Kamera (kann EXIF-GPS enthalten) und die neu kodierte Kopie (ADR 0019). Bisher blieben beide nach dem Upload liegen und wurden auch beim Abmelden nicht entfernt. ADR 0010 (Nachtrag 29.11.2026) löscht beim Abmelden Entwurfsdaten, damit auf einem abgegebenen Gerät nichts liegen bleibt. Für die Fotos gilt derselbe Gedanke. Dateien löschen geht mit den bisherigen Paketen nicht (Issue #280).

## Optionen

1. **`expo-file-system` als direkte Abhängigkeit:** offizielles Expo-Paket, steckt über `expo` bereits transitiv in der App (kein zusätzlicher nativer Code im Build), neue API mit `File` und `Directory`. Eine Zeile in `package.json`.
2. **Risiko akzeptieren:** Der App-Cache liegt in der Android-Sandbox (ADR 0010), `allowBackup=false` verhindert Backups. Kein neuer Code, aber Fotos mit Standort und Beleg bleiben bis zur Systembereinigung liegen, auch nach dem Abmelden.

## Entscheidung

Option 1. Die Datei- und Ordnerlöschung bleibt klein (`api/localFiles.ts`) und best-effort: ein Fehler wird geloggt, bricht aber weder Speichern noch Abmelden ab.

## Konsequenzen

- Gelöscht wird: die Kopie direkt nach dem Lesen, das Original nach erfolgreichem Upload oder wenn das Foto ersetzt, entfernt oder das Formular verlassen wird. Beim Abmelden werden die Cache-Ordner `ImagePicker` und `ImageManipulator` geleert. Entwürfe (ADR 0010) speichern kein Foto, ihr Inhalt wird also nie gebraucht.
- Wird die App beendet, bevor gespeichert wurde (z. B. während die Kamera-App offen ist), bliebe das Original mit möglichem GPS im Cache. Deshalb werden `ImagePicker` und `ImageManipulator` auch beim App-Start geleert: Dann hält kein Formular ein Foto, Entwürfe speichern keins, und `getPendingResultAsync` nutzen wir nicht.
- Beim Abmelden wird zusätzlich `image_cache` geleert, der Plattenzwischenspeicher von Fresco für angesehene Belege (signierte URL). Der Name ist Fresco-intern, ein fehlender Ordner ist nur ein Cache-Miss. Beim App-Start bleibt er unangetastet.
- Ein beim Abmelden noch laufender Upload schlägt fehl, weil seine Datei fehlt. Das ist akzeptiert.
- Das Original bleibt bis zum erfolgreichen Upload bestehen, damit "Speichern" nach einem Fehler wiederholbar ist.
- Die Ordnernamen stammen aus dem nativen Code der beiden Bibliotheken; ändern sie sich, greift das Aufräumen beim Abmelden nicht mehr (Jest prüft nur unsere Seite).
- Im Gespräch erklären: warum direkt eingetragen, obwohl schon transitiv vorhanden (Abhängigkeiten, die wir importieren, gehören in `package.json`).
