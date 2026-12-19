<!-- Quelle: Design-System-Artifact https://claude.ai/artifact/Unt5QgUmbjiLEz5nRNeCce (Stand 17.11.2026). Bei Widerspruch gelten docs/requirements.md und die ADRs. -->

# Tankwart Design-System

Das Design System der Tankwart-App: eine Android-App (Material Design 3, React Native/Expo) zum Erfassen von Betankungen, Auswerten von Verbrauch und Kosten und Finden günstiger Tankstellen inkl. Umweg. Grundlage sind die Stitch-Mockups des Teams (Stand 04.11.2026) mit ihrer Indigo-Palette, Manrope für Zahlen und Überschriften und Inter für Text.

## Charakter

Ruhig, präzise, vertrauenswürdig – eher Finanz-App als Autoblog. Jede Ansicht beantwortet eine Frage auf einen Blick („Wie viel verbrauche ich?“, „Wo lohnt sich Tanken gerade?“) und lässt sich mit einer Hand bedienen. Zahlen stehen im Mittelpunkt, Dekoration tritt zurück.

## Sprache und Inhalte

- Deutsch, Du-Form, kurze Sätze: „Erfasse deine erste Betankung“, nicht „Bitte erfassen Sie…“.
- Feste Begriffe (Glossar der Anforderungen): **Betankung** (nicht Tankung/Tankprotokoll), **Vollbetankung / Teilbetankung**, **Intervall**, **nicht gewertet**, **aktives Fahrzeug**.
- Zahlen im deutschen Format mit Einheit: „6,4 L/100 km“, „84.230 km“, „1,749 €/L“ (die hochgestellte dritte Nachkommastelle „1,74⁹ €/L“ gilt nur im PriceTag), „182,40 €“.
- Gesprochene Beträge sagen „Euro“ („182,40 Euro“), sichtbar steht „€“, denn TalkBack liest ein einzelnes „€“ schlecht. Das gilt für jedes Screenreader-Label mit einem Betrag.
- Live-Preise mit Abrufzeit: „abgerufen um 09:52“ – nie „vor 12 Min. aktualisiert“ (die Preisquelle liefert keinen Änderungszeitpunkt).
- Quellenangabe unter jeder Preisliste: „Preisdaten: Tankerkönig.de / MTS-K (CC BY 4.0)“.
- Keine internen Kennungen im UI: keine Screen-Nummern („7.11“), keine Anforderungs-IDs („[N-12]“), keine Komponentennamen („Tonal“), kein „Telemetrie“.

## Farbe

Die Marke ist **Indigo** (`primary` #4338CA) auf ruhigen Slate-Neutraltönen (`background` #F8FAFC, `surface` #FFFFFF, `on-surface` #0F172A).

- `primary`: Hauptaktionen, FAB, aktive Chips, Diagramme. `primary-container` (#E0E7FF) für tonale Flächen: Hero-Karte, Navigation-Indikator, Monatsköpfe, Info-Zeilen.
- `accent` Amber (#F59E0B) nur als **Fläche** mit dunklem Text: Labels „Günstigste“ und „Lohnt sich am meisten“, Spitzenwert im Diagramm.
- `price` (#B45309) ist die einzige Textfarbe für Literpreise.
- Status: `success`/`warning` (#16A34A, #D97706) aus den Mockups sind für Icons, Pfeile und Punkte gedacht; als Textfarbe erreichen sie auf Weiß nur ~3,2:1. Text setzt `success-strong` (#15803D) bzw. `warning-strong` (#C2410C); Badges nutzen die `*-container`-Paare.
- `error` (#DC2626) nur für Fehler und Löschen.
- Farbe trägt nie allein Bedeutung: Über/unter Ø, Geöffnet/Geschlossen und Ersparnis haben immer Pfeil oder Text.
- Dunkelmodus (N-13) ist als zweites Theme hinterlegt.

## Typografie

- **Manrope** (`--font-display`) für Kennzahlen, Preise, Überschriften und Listentitel – mit tabellarischen Ziffern, damit Beträge untereinander ruhig stehen.
- **Inter** (`--font-sans`) für Fließtext, Labels, Buttons und Formularwerte.
- `display-value` 44/52 für die eine große Kennzahl der Hero-Karte, `price-lg` 28/34 für Literpreise, `kpi-value` 22/28 für Kacheln und die Tageszahl der Verlaufszeile, `value-md` 16/24 für den Betrag in Listenzeilen (beide Manrope 700).
- Kleinste Größe 12 px (`label-sm`); Schrift skaliert mit der Systemschriftgröße.

## Layout

- 4-dp-Raster; Seitenrand `space-4` (16 dp), Abstand zwischen Karten `space-3`, zwischen Abschnitten `space-6`.
- Hochformat 412 × 915, einspaltig. Wichtigstes oben: Kennzahl, dann KPIs, dann Listen.
- Hauptscreens: Top App Bar (64 dp) + Inhalt + Navigation Bar (80 dp); Listen mit 88 dp Innenabstand unten, damit der Extended FAB nichts verdeckt.
- Formulare: große Felder, fixierter Speichern-Button unten, eine Top App Bar mit genau einem Titel.
- Touch-Ziele mindestens 48 × 48 dp (`touch-min`).

## Form und Tiefe

- Radien: Karten und KPI-Kacheln `radius-lg` (16), Hero und Bottom Sheet `radius-xl` (28), Chips `radius-sm` (8), Textfelder `radius-xs` (4), Buttons und Badges `radius-full`.
- Hierarchie über Tonwerte (surface, surface-variant, primary-container), Schatten nur dezent: `elevation-1` für Karten und KpiTiles, `elevation-3` für FAB, Sheets und Dialoge. Keine Verläufe.

## Ikonografie

Material Symbols Rounded, 24 dp, Strichstärke 400; gefüllt (`FILL 1`) nur für das aktive Navigationsziel und Sterne. Kernsymbole: `local_gas_station` (Betankung, Tankstelle), `directions_car` (Fahrzeug), `speed` (Kilometerstand), `receipt_long` (Verlauf), `monitoring` (Statistik), `south`/`north` (unter/über Ø, Ersparnis/teurer), `schedule` (Öffnungszeit), `my_location` (Standort). Keine Marken-Logos von Tankstellenketten, keine Fotos.

## Komponenten

Die Vorschauen nutzen `components/bundle.css` (Klassen mit Präfix `tw-`): Button, ExtendedFab, Badge, Chip, KpiTile, PriceTag, TextField, NavigationBar, TopAppBar, StationCard, EntryListItem. In der App werden sie mit react-native-paper (M3) umgesetzt; die Tokens sind die gemeinsame Quelle.

## Do / Don't

**Do:** eine dominante Kennzahl oder Aktion pro Screen · Lade-, Leer- und Fehlerzustände mitgestalten · Verbrauch immer mit „L/100 km“ · Preise mit hochgestellter dritter Stelle und Screenreader-Label.

**Don't:** Amber als Text auf hell · Avatar- oder Logo-Bilder in der Top App Bar · abgeschnittene Chip-Reihen · doppelte Kopfzeilen · NICE-TO-HAVE-Funktionen als feste Bestandteile von MUST-Screens darstellen · Statusfarben ohne Icon oder Text.

## Herkunft

Abgeleitet aus den Stitch-Mockups 7.1–7.11 (Tailwind-Konfiguration von 7.3 Home als Referenzpalette) und der Projekt-`DESIGN.md`. Bewusste Abweichung vom ersten Entwurf: Indigo statt Petrol als Markenfarbe. Ergänzt wurden kontraststarke Textvarianten für Status (`success-strong`, `warning-strong`), `outline-strong` für Bedienelement-Rahmen und das Dunkel-Theme.

# Komponenten-Richtlinien

## TopAppBar
Top App Bar, 64 dp, auf `surface`.

- **Hauptscreens:** links der Fahrzeugwechsler (Chip mit Auto-Icon, Name, Dropdown; Menü endet mit „Fahrzeuge verwalten“ und „Fahrzeug hinzufügen“), rechts nur das Zahnrad zu den Einstellungen.
- **Unterseiten:** Zurück- bzw. Schließen-Icon und Titel; genau ein Titel pro Screen.
- Kein Logo-Bild, kein Avatar-Button (Konto liegt in den Einstellungen), keine Platzhalter-Bilder.

## NavigationBar
M3 Navigation Bar, 80 dp, immer in dieser Reihenfolge: Home · Verlauf · Statistik · Tankstellen.

- Aktives Ziel: gefülltes Icon in einer 64 × 32 dp Pill aus `primary-container`.
- Labels immer sichtbar; keine fünfte Position, kein „Übersicht“ statt „Home“ (Mockup 7.7 Indigo-Variante weicht ab).
- Nur auf den vier Hauptscreens; Formulare und Details haben Zurück/Schließen in der Top App Bar.

## ExtendedFab
Extended FAB „Betankung erfassen“ unten rechts auf Home und Verlauf, 16 dp über der Navigation Bar.

- Label immer ausgeschrieben, nie nur „Tanken“.
- Listen bekommen unten 88 dp Innenabstand, damit der FAB keinen Inhalt verdeckt (Mockups Verlauf, Statistik, Tankstellen).
- Nicht auf Statistik, Tankstellen, Formularen und Detail-Screens.
- Snackbars auf Screens mit FAB stehen direkt über dem FAB (72 dp über der Navigation Bar), aus einer Quelle im Theme, damit sie weder FAB noch die neue Zeile verdecken. Meldungen in Formularen stehen im Layout zwischen Feldern und Speichern-Leiste statt als Overlay.

## Button
Material-3-Buttons in Pill-Form, mindestens 48 dp hoch.

- **Filled** (`tw-btn--filled`, `primary`): genau eine Hauptaktion pro Screen – „Speichern“, „Anmelden“, „Hier tanken“.
- **Tonal** (`primary-container`): sekundäre, häufige Aktionen – „Preise laden“, „Als aktiv setzen“, „Route“ (im Tankstellen-Detail links neben „Hier tanken“, beide gleich breit in der festen Leiste unten; bei sehr großer Schrift untereinander, „Hier tanken“ oben).
- **Outlined**: gleichwertige Alternativen – „Ort suchen“.
- **Text**: Inline-Aktionen in Karten – „Ändern“, „Verwerfen“.
- **Gefahr** (`error-container`): „Löschen“; öffnet immer einen Bestätigungsdialog.
- „Konto löschen“ (Einstellungen) ist die Ausnahme: roter Text-Button (`error`, Icon `account-remove-outline`) mit Abstand `space-4` zu „Abmelden“, damit er nicht versehentlich getroffen wird. Rot auf `surface` hat 4,8:1 (laut `tokens.json`), der Kontrast reicht also auch ohne Hintergrundfläche; zusätzlich tragen Icon und Text die Bedeutung, nicht nur die Farbe. Die Bestätigung ist ein Dialog mit Gefahr-Button (`error-container`); gibt es noch nicht gesendete Betankungen, nennt der Dialog sie zuerst.
- Deaktiviert: 38 % Deckkraft, bis Pflichtfelder gültig sind.

Labels sind Verben im Infinitiv, ohne Pfeil-Icons am Ende. Ausnahme ist „Route“: kurz und wie in Karten-Apps üblich.

## TextField
Outlined Text Field (M3) mit Label über dem Feld, 56 dp hoch, Rahmen `outline-strong`.

- Zahlenfelder: Zifferntastatur, Einheit rechts im Feld, Komma und Punkt erlaubt.
- Berechnetes Feld (Liter/€/L/Gesamt): `surface-variant`, ohne Rahmen, Einheit ersetzt durch „berechnet“.
- Fehler: 2 dp Rahmen `error`, Text darunter in `error`; Warnungen (P-03) als Hilfetext in `warning-strong`.
- Jedes Feld hat ein sichtbares Label – Platzhaltertext ersetzt kein Label (Mockup 7.1: E-Mail-Feld ohne Eingabebox).

## Chip
Filter-Chips; 32 dp hoch, Touch-Fläche 48 dp.

- Formulare: Auswahl-Chips (einfache Auswahl). Ausgewählt: `primary-container` + Häkchen-Icon. Nicht ausgewählt: Kontur `outline-strong`.
- Statistik: Die Kennzahl des Jahresdiagramms (km, Ausgaben, Ø-Preis, Verbrauch) wählt man mit Auswahl-Chips; TalkBack liest „Kennzahl: Verbrauch“. Die Chips der Kennzahl-Umschaltung und die Auswahl-Chips in Formularen reservieren die Breite des Häkchens (nicht gewählte Chips sind entsprechend breiter), damit die Reihe beim Auswählen weder springt noch anders umbricht; die Radius-Chips im Leerzustand tun das nicht, sonst würden sie bei Standardschrift umbrechen.
- Statistik, Jahresdiagramm: Bewusste Ausnahme zu 48 × 48 dp. Die zwölf Monats-Tippziele liegen nebeneinander, über die volle Diagrammhöhe und ohne Lücken (ca. 32 dp breit bei 411 dp Bildschirmbreite). Für TalkBack ist das Diagramm ein einziges einstellbares Element („Monat einstellbar“), das Monat und Wert ansagt und mit „Nächster/Vorheriger Monat“ weiterschaltet. Ein erneuter Tipp auf den gewählten Monat hebt die Auswahl wieder auf; für TalkBack gibt es dafür die Aktion „Auswahl aufheben“, nur solange ein Monat gewählt ist.
- Tankstellenliste: Kraftstoff, Radius und Sortierung als Dropdown-Chips in einer Zeile („Super E10 ▾“, „5 km ▾“, „Nach Preis ▾“). Sortierungen: „Nach Preis“, „Nach Entfernung“ und „Ersparnis“ (Kosten inkl. Umweg, ADR 0022; kurz, damit die Chips auf dem Pixel 8 in einer Zeile bleiben). Antippen öffnet ein Menü wie beim Fahrzeugwechsler, die Auswahl trägt ein Häkchen. TalkBack liest „Kraftstoff: Super E10“. Im Leerzustand bleiben die Radius-Auswahl-Chips (Radius zuerst größer wählen).
- Vierter Chip „Tankmenge 80 % ▾“ (25/50/80/100 %, Menü mit Schalter „Umweg einrechnen“ darunter, ADR 0022). Ist der Umweg aus, steht „Tankmenge 80 % · ohne Umweg“ im Chip. Auf dem Pixel 8 bricht er in eine zweite Zeile um.
- Verlauf: Zwei Dropdown-Chips über der Liste, „Alle Tankstellen ▾“ und „Gesamter Zeitraum ▾“ (Zeitraum: 3 Monate, 12 Monate, Gesamter Zeitraum). Ein vom Standard abweichender Filter ist hervorgehoben (Container-Farbe `secondary-container` und Häkchen vor dem Text), TalkBack liest „Tankstelle: Aral“ und meldet „ausgeklappt“, solange das Menü offen ist. Die Chips brechen bei großer Schrift um. Die Verlaufs-Chips behalten die Breite ihres Standardtexts, solange ein Wert gewählt ist: Das Häkchen geht von der Textfläche ab, ein längerer Wert weitet den Chip. Die Monatssummen zählen nur die gelisteten Betankungen. Ohne Treffer steht ein Hinweis mit „Filter zurücksetzen“.
- Lange Namen in allen Dropdown-Chips: Die Breite ist auf die Zeile begrenzt, der Text bricht auf bis zu zwei Zeilen um und wird erst danach am Ende gekürzt. Der Dropdown-Pfeil steht neben dem Text und bleibt immer sichtbar. TalkBack liest den vollen Namen.
- Chip-Reihen dürfen nicht abgeschnitten werden: umbrechen oder horizontal scrollbar mit sichtbarem Anschnitt am rechten Rand (Mockup 7.4 schneidet „Diesel“ ab, 7.8 den Radius).
- Kraftstoffliste immer vollständig: Super E5, Super E10, Diesel (nur die Sorten von Tankerkönig, Entscheidung vom 17.11.2026).

## Badge
Kleine Pill-Labels für Zustände; Farbe trägt nie allein die Bedeutung.

- **success-container**: „Geöffnet“, Verbrauch unter Ø (mit ↓).
- **warning-container**: Verbrauch über Ø (mit ↑) in der Betankungsansicht. Die Verlaufszeilen haben keine Badges (siehe EntryListItem), außer dem Sync-Zustand einer offline erfassten Betankung.
- Sync-Zustand (Verlaufszeile und Detail, immer mit Icon): „Noch nicht gesendet“ **neutral** mit Wolken-Icon, „Nicht gespeichert“ **warning-container** mit Warn-Icon. Nicht gespeicherte zählen in keiner Summe.
- **accent** (Amber-Fläche, dunkler Text): „Günstigste“ bzw. „Günstigste inkl. Umweg“ (wenn der Umweg eingerechnet ist, darf bei großer Schrift umbrechen), „Lohnt sich am meisten“ – höchstens ein Badge je Art pro Liste.
- **neutral**: „Geschlossen“, „nicht gewertet“, „Referenz“.
- Verbrauchswerte immer mit Einheit („6,1 L/100 km“, nicht „6,1 L“).

## Banner
Hinweis über einer Liste oder einem Detail, die sichtbar bleiben: Aktualisieren ist fehlgeschlagen, die alten Daten stehen darunter (`RefreshFailedBanner`). Nicht Paper-`Banner` (ca. 137 dp hoch), sondern eine Zeile auf `surface`, `elevation-1`.
- Aufbau: Icon (`on-surface-variant`), Meldung, Textbutton „Erneut versuchen“. Während der Wiederholung zeigt der Button einen Spinner und ist deaktiviert, die Breite bleibt gleich.
- Die Meldung nennt, was der Nutzer stattdessen sieht („Preise von 09:52“); sie ist die einzige Live-Region der Zeile, damit der Button beim Wiederholen nicht vorgelesen wird.
- Bei „unauthorized“ (Icon `account-alert-outline`) steht zusätzlich der Textbutton „Abmelden“ (Icon `logout`, fest, damit die Breite beim Laden nicht springt). Dann hat die Meldung die volle Breite, beide Buttons stehen darunter in einer Reihe, rechtsbündig: „Abmelden“, dann „Erneut versuchen“. „Abmelden“ fragt wie in den Einstellungen nach (Dialog nennt nicht gesendete Betankungen); Wiederholen bleibt möglich.
- Buttons mindestens 48 dp hoch. Bei großer Schrift oder langer Meldung bricht der Button unter die Meldung und bleibt am rechten Rand.
- Ersetzt keinen Fehlerzustand: ohne Daten gibt es den Vollbild-Fehler (Icon, Meldung, „Erneut versuchen“, bei „unauthorized“ zusätzlich „Abmelden“).

## KpiTile
Kennzahl-Kachel auf `surface` mit `elevation-1` (Schatten nur im Hellmodus; im Dunkelmodus hebt der Tonwert von `surface` sie ab): Label oben (label-sm), Wert darunter (kpi-value, Manrope, tabellarische Ziffern), Einheit kleiner.

- Reihe mit drei Kacheln auf Home, 2 × 2-Raster auf Statistik.
- Auf Home mit dekorativem Icon (`primary`) oben, dann Wert, Einheit und darunter das Label (`valueFirst`); auf Statistik Label oben. Die Reichweite ist dort keine Kachel, sondern eine Textzeile mit Icon: „Reichweite voller Tank: **ca. 780 km**“ (ohne Verbrauch ausgeblendet). Der Herstellervergleich steht ebenfalls als Textzeile mit Icon direkt unter den Kacheln: „↑ Ø-Verbrauch 0,6 L/100 km über Herstellerangabe“ (Pfeil nach oben, unten oder Gleichzeichen, Pfeil und Text tragen die Bedeutung, nicht die Farbe; ohne Herstellerwert ausgeblendet).
- Labels in `on-surface`, wie die Werte (17,9:1 auf `surface`).
- Zeitraum gehört ins Label („Kosten (Nov.)“), nicht in einen Untertitel.
- Ohne Wert: Strich, in der Einheitenzeile ein kurzer Grund (wird vorgelesen).
- Literpreis in der Kachel als Klartext ohne Hochstellung in `on-surface`, Einheit „€/L“ in der Einheitenzeile, damit alle Kacheln gleich aussehen.

## Hero-Karte (Home)
Auf `primary-container`: Label „Ausgaben Dezember 2026“, der Betrag groß (`display-value`) mit „1 Betankung“ und Litern rechts daneben (ab Systemschrift 1,1 darunter). Darunter zwei Vergleichsbalken (Monatskürzel, Balken 8 dp mit `radius-full`, Betrag rechts): aktueller Monat in `primary`, Vormonat in `on-surface-variant`, beide im Verhältnis zum größeren Betrag. Danach die Differenzzeile. Ohne Vormonat entfallen die Balken, es bleibt „Im Vormonat hast du nicht getankt“. Die Karte ist ein Knoten für TalkBack und nennt den Vormonatsbetrag im Label; die Balken sind ausgeblendet.

## PriceTag
Literpreis wie an der Preistafel: „1,74⁹ €“ in `price` (dunkles Amber), Manrope 700, dritte Nachkommastelle hochgestellt mit 60 % Größe.

- Immer mit `accessibilityLabel` „1 Euro 74,9 Cent pro Liter“.
- Darunter optional die Ersparnis-Zeile (N-08): `success-strong` + ↓ „spart … inkl. Umweg“, `warning-strong` + ↑ „… teurer“, neutral „Referenz · nächste Tankstelle“.
- Nur auf `surface` oder `background`, nie auf `surface-variant`.

## StationCard
Karte einer Tankstelle in der Umkreisliste (7.8) und auf Home (N-02).

- Optional oben das Label (Amber), über der ganzen Zeile, damit der Preis auf Höhe des Namens steht. Darunter links Name, Adresse · Entfernung, rechts PriceTag mit dem Geöffnet/Geschlossen-Badge darunter.
- Ab Systemschrift 1,1 (`STATION_CARD_STACK_SCALE`) stehen PriceTag und Badge nebeneinander in einer Zeile unter Name und Adresse, damit die Texte die volle Breite behalten. Reihenfolge und Screenreader-Label bleiben gleich.
- Die günstigste Karte hat zusätzlich einen 2 dp Rahmen `primary`; Label und Ersparnis-Zeile bleiben (Farbe nie allein).
- Fußzeile: bei der günstigsten Karte die Ersparnis-Zeile. Ist der Umweg eingerechnet, nennt das Label ihn („Günstigste inkl. Umweg“), ebenso das Screenreader-Label.
- Ohne Verbrauch (auch während die Betankungen laden oder bei einem Ladefehler): Ersparnis-Zeile ohne „inkl. Umweg“, darunter eine eigene Hinweiszeile „Ohne Umweg gerechnet (Verbrauch unbekannt).“ in `on-surface-variant`, `bodySmall`. Die Einschränkung steht im Text, nicht in der Farbe, und sieht nicht wie ein Erfolg aus.
- Die Kostenaufschlüsselung (Tanken/Anfahrt/Gesamt) gehört ins Tankstellen-Detail, nicht in die Liste.
- Ganze Karte antippbar → Tankstellen-Detail.

## Kostenblock (Tankstellen-Detail)
Zeigt, was das Tanken an dieser Tankstelle kostet, mit Überschrift „Kosten für <Sorte>, Tankmenge <Anteil> %“. Zeilen (`DetailRow`): Tanken (Menge), Anfahrt (nur wenn der Umweg eingerechnet ist) und Gesamt. Der Betrag von Gesamt steht fett in `value-md`, die anderen Beträge im normalen Text. Ist der Umweg nicht eingerechnet, nennt ein Hinweis in `bodySmall` den Grund. Ohne Fahrzeug, ohne Route (Detail nicht aus der Liste geöffnet) oder ohne die gewählte Sorte an der Tankstelle bleibt der Block mit der Überschrift „Kosten“ und einem erklärenden Satz stehen, ohne Beträge. Screenreader lesen jede Zeile als eine Einheit („Gesamt: 64,76 Euro“).

## EntryListItem
Zeile einer Betankung im Verlauf (7.5), mindestens 72 dp hoch.

- Zeitleiste, kein Avatar: links eine feste Datumsspalte (44 dp, Tag groß in `kpi-value`, Monat klein darunter), daneben Punkt (`primary`-Ring, mittig auf der ersten Textzeile, auch bei großer Systemschrift) und eine vertikale Linie (`outline-strong`, in beiden Modi sichtbar). Die Linie läuft durch die ganze Liste, auch über die Monatsgrenzen; nur beim letzten Eintrag endet sie am Punkt. Punkt und Linie sind dekorativ und für TalkBack versteckt.
- Rechts davon: Tankstelle (Titel) und der Betrag fett (`value-md`) in der ersten Zeile, darunter die Detailzeile ohne Chips: „34,4 L · 1,689 €/L · ↓ 6,1 L/100 km“ mit dem Literpreis in `price`.
- Ab Systemschrift 1,2 (`LARGE_FONT_SCALE`) entfällt die Datumsspalte, das Datum steht als eigene Zeile über der Tankstelle, die Linie bleibt.
- Der Verbrauch steht als Text mit Trendpfeil (↓ besser in `success-strong`, ↑ schlechter in `warning-strong`, = wie im Schnitt neutral); die Farbe unterstützt nur, Pfeil und Text tragen die Bedeutung. Bester Verbrauch: kleiner gefüllter Pokal hinter dem Verbrauch. Nicht gewertete Intervalle: „nicht gewertet“ statt des Werts. Pfeil und Pokal wachsen mit der Systemschrift (bis 24 dp).
- Teilbetankung: das Wort „(Teil)“ hinter den Litern in `on-surface-variant`, kein Verbrauch.
- Schnäppchen: das Wort „· Schnäppchen“ klein (`labelMedium`) und grau (`on-surface-variant`) direkt hinter dem Tankstellennamen in der Titelzeile, im selben Textblock wie der Name. Der Betrag rechts wird nie verdrängt: lange Namen brechen auf zwei Zeilen um und werden dann gekürzt, bei großer Schrift bricht das Wort mit um.
- Schnäppchen = Betankung unter dem Ø-Literpreis des Monats. Kein Badge, nur dieses Wort. Das Screenreader-Label sagt „Schnäppchen, Literpreis unter dem Monatsdurchschnitt“.
- Das Screenreader-Label der Zeile nennt: Sync-Zustand (falls vorhanden), Tankstelle, Schnäppchen, Datum (Monat ausgeschrieben, Jahr nur bei einem anderen Jahr), Liter, Preis, Betrag, dann Teilbetankung, Verbrauch mit Trend und „Bester Verbrauch“ als Text. Einheiten stehen ausgeschrieben („Liter“, „Euro“); die Icons sind dekorativ.
- Die Zeile hat zwei Textzeilen (Titel, Details). Die Detailzeile passt bei Schrift 1,0 und 1,3 auf eine Zeile, bei sehr großer Schrift bricht sie zwischen den Teilen um, der Trenner „·“ bleibt am Ende des vorherigen Teils.
- Monatsköpfe darüber, schlank: der Monat als Pille in `primary-container` links, die Zeitleisten-Linie läuft hinter ihr durch (vor dem ersten Monat beginnt sie erst an der Pille); rechts „112,69 € · 2 Betankungen · 66,8 L“ (Summe fett). Sie scrollen mit der Liste (nicht sticky). Ab Systemschrift 1,2 steht die Summe unter der Pille, eingerückt auf den Text der Zeilen, die Details in einer zweiten Zeile.
- Die Zeilen liegen ohne Divider untereinander, die Zeitleiste gliedert sie.
- Auf Home unter „Zuletzt getankt“: die letzten zwei Betankungen als dieselben Zeilen, ohne Karte, mit Textbutton „Verlauf“ rechts in der Überschrift (wechselt zum Verlauf-Tab, kein Pfeil-Icon). Die Linie verbindet beide Zeilen, über der ersten Zeile beginnt sie erst am Punkt (kein Monatskopf).
