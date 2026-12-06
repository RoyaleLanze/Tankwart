# 0022 – Ersparnis inklusive Umweg

- **Status:** Accepted
- **Datum:** 2026-12-05
- **Entscheider:** @SealJonny, @RoyaleLanze

## Kontext

M10 vergleicht nur Literpreise: Die günstigste Tankstelle spart gegenüber der nächsten „Preisdifferenz × 80 % der Tankgröße“. Eine billige Tankstelle in 10 km Entfernung kann aber teurer sein, wenn man die Fahrt dorthin mitrechnet. Das NICE #100 rechnet deshalb die Anfahrt ein, mit Sortierung „Ersparnis“ und einstellbarer Tankmenge. Offen waren drei Fragen: woher der Verbrauch kommt, wie der Umweg aus der Luftlinie von Tankerkönig berechnet wird und wo die gewählte Tankmenge gespeichert wird.

## Optionen

**Verbrauch**
1. **Ø aus den Betankungen** (Volltank-Methode, `refuelings/logic/consumption.ts`): echter Wert, fehlt aber bei neuen Fahrzeugen (unter zwei Volltankungen).
2. **Herstellerangabe** (`manufacturer_consumption_ml_per_100km`): sofort da, aber optional und meist zu niedrig.
3. **Ø, sonst Herstellerangabe:** nutzt den besten vorhandenen Wert. Fehlt beides, wird der Umweg nicht eingerechnet, und die App sagt das.

**Umweg** (Tankerkönig liefert nur die Luftlinie)
1. **2 × Luftlinie** (hin und zurück): einfach, unterschätzt den Straßenweg.
2. **Nur der Mehrweg gegenüber der nächsten Tankstelle:** schwerer zu erklären, die nächste Tankstelle hätte dann gar keine Anfahrt.
3. **2 × Luftlinie × Straßenfaktor:** wie 1, aber mit einem Faktor für den längeren Straßenweg.

**Tankmenge**
1. **Fest 80 %** (M10): nichts einzustellen, passt aber nicht zu jedem Tankverhalten.
2. **Auswahl, gespeichert in `profiles`:** geräteübergreifend, aber eine Änderung am Datenmodell für eine Anzeigeeinstellung.
3. **Auswahl 25/50/80/100 %, gespeichert nur auf dem Gerät** (`localStorage`, ADR 0010): keine Änderung am Datenmodell.

## Entscheidung

Entschieden von @SealJonny am 05.12.2026 (Kommentar in #100):

- **Verbrauch:** Option 3, Ø der letzten 12 Monate aus den Betankungen (derselbe Wert wie auf Home, `homeOverview`), sonst die Herstellerangabe. Fehlt beides, wird der Umweg nicht eingerechnet, und die Ersparnis-Zeile sagt das in Text (nicht nur über Farbe). Sie nennt keinen Grund, denn auch ein Ladefehler der Betankungen führt dorthin. Die Überschrift der Sortierung „Ersparnis“ nennt den Umweg nur, wenn er eingerechnet ist.
- **Umweg:** Option 3, `2 × Luftlinie × 1,3`. Der Faktor steht als benannte Konstante in `stations/logic/` (1,3 ist eine übliche Faustregel für das Verhältnis Straßenweg zu Luftlinie).
- **Tankmenge:** Option 3, Auswahl 25/50/80/100 % der Tankgröße, Standard 80 % (M10), gespeichert nur auf dem Gerät.

So wird gerechnet (alles in ganzen Zahlen wie in der Datenbank):
- Kosten an einer Tankstelle = Literpreis × (Tankmenge + Umweg-Liter). Der Sprit für die Anfahrt kostet den Preis dieser Tankstelle.
- Umweg-Liter = 2 × Entfernung × 1,3 × Verbrauch, einmal auf ganze ml gerundet.
- Hervorgehoben wird die geöffnete Tankstelle mit den geringsten Kosten. Die Ersparnis ist die Differenz zur nächsten geöffneten Tankstelle, deren Anfahrt ebenfalls zählt. Die Kosten werden je Tankstelle einmal auf Cent gerundet, die Ersparnis ist die Differenz dieser gerundeten Summen. So stimmen Liste und Detailansicht auf den Cent überein (Nachtrag @SealJonny, 05.12.2026; vorher wurde die Differenz erst am Ende gerundet).
- Das Label heißt dann „Günstigste inkl. Umweg“ (auch im TalkBack-Label), denn die hervorgehobene Tankstelle hat nicht unbedingt den niedrigsten Literpreis. Ohne Verbrauch bleibt es bei „Günstigste“ (Nachtrag @SealJonny, 05.12.2026).
- Sortierung „Ersparnis“ ordnet nach diesen Kosten.

Umgesetzt in zwei PRs: PR 1 mit dieser ADR, Logik, Sortierung und Ersparnis-Zeile (feste 80 %), PR 2 mit der Kostenaufschlüsselung im Detail und der Auswahl der Tankmenge.

## Konsequenzen

- Keine neue Abhängigkeit, keine Änderung am Datenmodell. Die Tankmenge geht auf einem neuen Gerät auf 80 % zurück.
- Die Luftlinie mit Faktor ist eine Schätzung. Eine echte Route bräuchte einen Routing-Dienst, den wir bewusst nicht anbinden.
- Ohne Verbrauch entspricht die Ersparnis wieder M10 (nur Preisdifferenz). Das muss die App sagen, damit niemand die Zahl für „inkl. Umweg“ hält.
- Im Übergabegespräch erklären: die Formel, warum ganze Zahlen (Zehntelcent × ml) und je Tankstelle erst am Ende gerundet wird, und warum die nächste Tankstelle auch eine Anfahrt hat.
