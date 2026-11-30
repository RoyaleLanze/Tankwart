# 0018 – Ortssuche über eine mitgelieferte PLZ-/Ortsliste

- **Status:** Accepted
- **Datum:** 2026-11-29
- **Entscheider:** @SealJonny, @RoyaleLanze

## Kontext

M9 verlangt die Tankstellenliste auch für einen „gesuchten Ort“, M15 die manuelle Ortssuche ohne Standortfreigabe. ADR 0002 sah dafür den Geräte-Geocoder (`geocodeAsync` aus expo-location) vor. Auf Android wirft er ohne Standortfreigabe `LocationUnauthorizedException`, also genau im M15-Fall (gefunden in #16, Teil 2c). @SealJonny hat am 29.11. entschieden, keinen Geocoding-Dienst anzubinden, sondern eine deutsche PLZ-/Ortsliste mitzuliefern (Kommentar in #16). Offen sind hier Datenquelle, Lizenz, Größe und wie die Datei erzeugt wird.

Eingegeben wird „Ort oder PLZ“. Straßen braucht M9 nicht. Für die Tankerkönig-Abfrage reicht ein Mittelpunkt (lat/lng).

## Optionen

1. **GeoNames, Postleitzahlen DE** (`download.geonames.org/export/zip/DE.zip`, 379 KB gepackt, wird laufend aktualisiert)
   - Lizenz CC BY 4.0. Verlangt wird nur die Nennung von GeoNames mit Link, kommerzielle Nutzung ist erlaubt.
   - Tab-getrennt: PLZ, Ortsname, Bundesland, Kreis, Gemeinde, lat, lng, Genauigkeit. Eine Zeile pro Paar aus PLZ und Ort.
   - Die Koordinaten sind laut readme „estimated“ (Ortsmittelpunkt). Für einen Umkreis ab 2 km reicht das.
   - Daten „as is“, ohne Gewähr.
2. **OpenStreetMap-Auszüge** (z. B. PLZ-Gebiete von suche-postleitzahl.org)
   - Genauer, teils als Flächen.
   - Lizenz ODbL mit Share-Alike für abgeleitete Datenbanken, das ist schwerer zu erklären und einzuhalten.
   - Flächen sind deutlich größer als Punkte.
3. **OpenGeoDB:** früher üblich, wird nicht mehr gepflegt, daher veraltete PLZ.
4. **Edge Function mit freiem Geocoder** (Nominatim/Photon), schon am 29.11. verworfen
   - Externer Dienst mit Nutzungsregeln (Nominatim höchstens 1 Anfrage pro Sekunde, eigener User-Agent).
   - Braucht Netz und etwa den doppelten Aufwand.

## Empfehlung

Option 1, GeoNames. Die Lizenz ist einfach, die Datenmenge klein, und es gibt keinen Dienst und keine neue Abhängigkeit.

So würde es umgesetzt:
- **Erzeugen:** Ein Skript `scripts/build-places.mjs` (nur Node-Bordmittel) liest die von Hand entpackte `DE.txt` und schreibt `src/features/stations/data/places-de.json`. Pro Eintrag kommen nur PLZ, Ortsname, Bundesland, lat und lng hinein, Koordinaten auf 3 Nachkommastellen gerundet (etwa 100 m). Doppelte Paare aus PLZ und Ort werden entfernt.
  - Der Download bleibt Handarbeit. So lädt kein Skript und kein Agent etwas aus dem Netz, und der Stand ist reproduzierbar (Datum im Kopf der JSON-Datei).
  - Die JSON-Datei gilt als generiert, zählt also nicht zur Diff-Grenze, und wird nur über das Skript geändert.
- **Größe:** geschätzt 0,5–1 MB im JS-Bundle. Der genaue Wert kommt in die PR.
- **Laden:** Die Liste wird erst beim ersten Suchen geladen (`require` in `api/`), nicht beim App-Start.
- **Suchen:** Eine reine Funktion in `logic/` ohne IO, mit Jest-Tests.
  - Groß- und Kleinschreibung, Umlaute und ß werden vor dem Vergleich vereinheitlicht.
  - Fünf Ziffern: exakte PLZ.
  - Sonst Ortsname: exakte Treffer zuerst, dann Treffer am Wortanfang.
  - Mehrere Orte mit gleichem Namen (z. B. „Neustadt“) als Auswahl mit Bundesland, höchstens 5 Einträge.
  - Mehrere PLZ desselben Orts werden zu einem Eintrag zusammengefasst (Mittelwert der Koordinaten).
- **Quellenangabe:** „Ortsdaten: GeoNames (CC BY 4.0)“ mit Link, neben der Tankerkönig-Angabe in der Liste, als Übersetzungsschlüssel.
- **Code:** `api/geocode.ts` aus `feat/16-place-search` wird durch die Suche über die Liste ersetzt. Der Rest des Branches (Suchfeld, `useSearchOrigin`, Zustände) bleibt.

## Entscheidung

Option 1, GeoNames, wie empfohlen umgesetzt. Mehrdeutige Ortsnamen erscheinen als Auswahl mit Bundesland. Entschieden von @SealJonny am 29.11.2026.

## Konsequenzen

- Die Ortssuche funktioniert ohne Standortfreigabe und ohne Netz. Nur der Preisabruf braucht danach Netz.
- Ortsteile und Straßen findet die Suche nicht, nur Orte und PLZ aus GeoNames.
- Die Daten veralten langsam (neue PLZ sind selten). Aktualisieren heißt: `DE.txt` neu laden und das Skript laufen lassen.
- ADR 0002 wird in diesem Punkt (Ortssuche über `geocodeAsync`) ersetzt. Der Standort selbst bleibt bei expo-location.
- Im Übergabegespräch erklären können: warum keine Geräte-API (Android verlangt die Freigabe) und kein Dienst, die Lizenzpflicht (Quellenangabe), und dass die Suche eine reine, getestete Funktion ist.

## Nachtrag 30.11.

Entschieden von @SealJonny am 30.11.2026 (Kommentar in #161), umgesetzt in #16 Teil 2c:

- **Landkreis im Schlüssel:** Gleicher Ortsname im selben Bundesland, aber in verschiedenen Landkreisen, sind getrennte Einträge. Das ersetzt den gemittelten Punkt über alle gleichnamigen Orte eines Bundeslands (Abschnitt „Suchen“, letzter Punkt). Mehrere PLZ desselben Orts im selben Kreis werden weiter zusammengefasst.
- **Anzeige:** Der Name steht allein, solange er eindeutig ist. Sonst kommt das Bundesland dazu („Neustadt, Bayern“), und nur wo auch das nicht reicht, der Kreis („Hausen (Landkreis Miltenberg)“).
- **Dateiformat:** Pro Eintrag PLZ, Ortsname, Bundesland, Kreis, lat, lng. Der Kreis ist nur gefüllt, wo der Name im Bundesland in mehreren Kreisen vorkommt (sonst leer), damit die Datei klein bleibt. Die Bundesländer stehen auf Deutsch (GeoNames liefert einige auf Englisch).
- **Eingabe:** Ein fünfstelliger Teil („44137 Dortmund“, „Dortmund 44135“) gilt als PLZ, der Rest schränkt die Treffer nach dem Ortsnamen ein. Umlaute gelten beim Vergleich zusätzlich als a/o/u („munchen“ findet München), neben ae/oe/ue.
- **Größe:** Mit Kreis und ohne Firmeneinträge (siehe unten) etwa 1,0 MB (227 KB gezippt) statt der geschätzten 0,5–1 MB, bei 17.551 Einträgen.
- **Firmen- und Behördeneinträge:** Die Datei enthält auch Firmen- und Behörden-PLZ („Koeln messe GmbH“, „Amtsgericht Köln“), alle ohne Genauigkeitsangabe (Spalte 12 leer, echte kleine Orte teils auch). Der Generator verwirft nur Zeilen ohne Genauigkeit, deren Name ein Wort aus einer benannten Liste enthält (GmbH, AG, Gericht, Agentur, Versicherung, Kasse, Zeitung, Amt …, auch als Wortende wie „Amtsgericht“). Zeilen mit Genauigkeit bleiben immer, echte Orte ohne sie auch. Bekannte Lücken: Vereinzelt rutscht ein Firmenname durch, „Halle (Saale)“ heißt „Halle“, und gleichnamige Orte im selben Kreis werden gemittelt. Entschieden von @SealJonny am 30.11.2026 (Kommentar in #189).
