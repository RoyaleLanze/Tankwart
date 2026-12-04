# 0021 – Datumsauswahl über @react-native-community/datetimepicker

- **Status:** Accepted
- **Datum:** 2026-12-03
- **Entscheider:** @SealJonny

## Kontext

Im Betankungsformular (M3, M4) wurde das Datum als Text im Format JJJJ-MM-TT getippt. Das ist fehleranfällig und für deutsche Nutzer ungewohnt (Issue #122). Gewünscht ist eine Kalenderauswahl, in der Tage in der Zukunft nicht wählbar sind (M4). Die App läuft nur auf Android (ADR 0002), react-native-paper bringt keine Datumsauswahl mit (ADR 0004).

## Optionen

1. **`@react-native-community/datetimepicker`:** nativer Android-Dialog, gepflegt (aktuelle Version 9.x), von Expo SDK 58 mitversioniert und über `npx expo install` passend installierbar. TalkBack und Sprache kommen vom System. Nachteil: natives Modul, nach der Installation ist ein neuer Build nötig (`npm run android`), und der Dialog ist ein Android-Systemdialog, den unser Paper-Theme nicht erreicht. Nur die Akzentfarbe lässt sich über das mitgelieferte Config-Plugin setzen.
2. **`react-native-paper-dates`:** passt optisch zum Paper-Theme, rein JavaScript. Nachteile: eigene Übersetzungen müssen registriert werden, mehr Code und Konfiguration, keine native Barrierefreiheit des System-Dialogs, nicht von Expo mitversioniert.

## Entscheidung

Wir nehmen Option 1 (Entscheidung @SealJonny am 01.12.2026 im Issue #122), weil der native Dialog wenig Code braucht, vertraut bedient wird und Expo die passende Version vorgibt.

## Konsequenzen

- Der Formularwert bleibt das ISO-Datum (YYYY-MM-DD). Die Umrechnung Date ↔ ISO läuft in lokaler Zeit (`isoDateToLocalDate`, `todayIsoDate`), nie über `toISOString()`, das UTC liefert und den Tag verschieben kann.
- Die Regeln (`dateInFuture`) bleiben die Quelle der Wahrheit; `maximumDate` im Dialog ist nur eine Bedienhilfe.
- Beim Wechsel auf iOS oder Web bräuchte es eine andere Darstellung, weil `DateTimePickerAndroid` nur Android kennt.
- Die Akzentfarbe des Dialogs kommt über das Config-Plugin des Pakets aus dem hellen Token `primary` (auch für Dunkel, weil der Plugin-Dialog immer hell bleibt), eingetragen in `app.config.ts`. Eine Änderung braucht einen neuen nativen Build.
- Die Sprache des Dialogs folgt der Systemsprache (auf einem deutschen Gerät deutsch), nicht unserer App-Sprache.
