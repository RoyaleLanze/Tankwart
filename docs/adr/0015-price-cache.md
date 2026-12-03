# 0015 – Preis-Cache in Postgres

- **Status:** Accepted
- **Datum:** 2026-11-25
- **Entscheider:** @SealJonny

## Kontext

ADR 0005 legt fest, dass die Edge Function `prices` die Antworten von Tankerkönig „kurz in Postgres cacht“. Offen ist, wie dieser Cache aussieht. Tankerkönig bittet Home-Automation- und Smart-Mirror-Systeme, nicht öfter als alle 5 Minuten abzufragen, und Apps, nur auf Nutzeraktion abzufragen (M9). Die App braucht zu jedem Ergebnis die Abrufzeit (M9, M15).

## Optionen

1. **Tabelle `price_cache` (Empfehlung):** eine Zeile je Anfrage (`cache_key text` als Primärschlüssel, `payload jsonb`, `fetched_at timestamptz`). Überlebt Kaltstarts der Function und gilt für alle Nutzer gemeinsam. Dafür kommt eine Tabelle dazu, die vor App-Nutzern geschützt werden muss.
2. **Nur im Speicher der Function:** kein Schema, aber bei jedem Kaltstart und für jede Instanz leer. Widerspricht ADR 0005.
3. **Kein Cache:** am einfachsten, aber jede Suche geht direkt an Tankerkönig, und wiederholte Abfragen innerhalb von 5 Minuten sind nicht ausgeschlossen.

## Entscheidung

Wir nehmen Option 1, weil sie ADR 0005 umsetzt, Tankerkönig entlastet und mit einer kleinen Tabelle auskommt.

## Konsequenzen

- RLS ist aktiviert, aber ohne Policy, und `anon` sowie `authenticated` sind alle Rechte entzogen (`revoke all`). Nur die Function greift mit der Service Role zu. So kann kein Nutzer den Cache lesen oder mit falschen Preisen füllen. Ein pgTAP-Test weist das nach.
- Zeilen werden je Schlüssel überschrieben (Upsert). Bei jedem Schreiben löscht die Function außerdem alle Einträge, die älter als die TTL sind, damit die Tabelle nicht wächst. Seit dem Nachtrag vom 03.12.2026 erst nach 24 Stunden (siehe unten).
- Umkreissuchen sind nur innerhalb Deutschlands erlaubt (`GERMANY_BOUNDS`, Breite 47,2–55,1, Länge 5,8–15,1), weil Tankerkönig nur Deutschland abdeckt. Andere Positionen lehnt die Function mit `outsideGermany` ab. Das begrenzt auch die Zahl möglicher Cache-Schlüssel.
- TTL 5 Minuten (`CACHE_TTL_MS`). Koordinaten werden auf 3 Nachkommastellen gerundet (etwa 100 m), damit nahe Anfragen sich einen Eintrag teilen. Der Aufruf an Tankerkönig bricht nach 8 s ab.
- Tankerkönig misst die Entfernungen vom gerundeten Punkt aus, sie können also um bis zu etwa 70 m abweichen. Das nehmen wir für den Cache in Kauf. Braucht die 2-km-Regel (M5) es genauer, kann die App die Entfernung aus der echten Position neu berechnen.
- Im Übergabegespräch erklären können: warum RLS ohne Policy die Tabelle sperrt (nur die Service Role umgeht RLS) und warum gerundet wird (mehr Cache-Treffer, weniger Abfragen).

## Ergänzung 25.11.2026: Rate-Limit pro Nutzer (#75)

### Kontext

Alle Nutzer teilen sich einen Tankerkönig-Key. Jede neue Koordinate oder Station ist ein Cache-Fehltreffer und löst einen echten Abruf aus. Ein einzelner Nutzer (oder ein Skript mit seinem Token) könnte so viele Abrufe erzeugen, dass Tankerkönig den Key sperrt und die Preise für alle ausfallen (Security-Befund aus PR #70).

### Optionen

1. **Festes Minutenfenster (Empfehlung):** eine Zeile je Nutzer und Minute in `price_rate_limit`, hochgezählt von einer SQL-Funktion. Einfach zu verstehen und zu testen. An einer Minutengrenze sind kurz bis zu doppelt so viele Abrufe möglich.
2. **Gleitendes Fenster:** genauer, braucht aber einen Zeitstempel je Abruf oder eine Gewichtung zweier Fenster. Mehr Code und Zeilen für wenig Nutzen.
3. **Kein Limit:** kein Aufwand, aber der gemeinsame Key bleibt ungeschützt.

### Entscheidung

Wir nehmen Option 1 mit **10 echten Abrufen pro Nutzer und Minute** (`RATE_LIMIT_PER_MINUTE`), gewählt von @SealJonny. Wer darüber liegt, bekommt HTTP 429 mit dem Fehlercode `rateLimited` (ADR 0014) und dem Header `Retry-After` (Sekunden bis zum nächsten Fenster). Liegt für die Anfrage ein abgelaufener Cache-Eintrag vor, liefert die Function stattdessen diesen mit seinem `fetchedAt`, weil alte Preise besser sind als keine.

### Konsequenzen

- Tabelle `price_rate_limit (user_id, window_start, count)` mit Fremdschlüssel auf `auth.users` (`on delete cascade`). Geschützt wie `price_cache`: RLS ohne Policy, `revoke all` für `anon` und `authenticated`. Die Funktion `hit_price_rate_limit` zählt atomar (`insert … on conflict do update`) und darf nur von der Service Role ausgeführt werden. Beim Zählen löscht sie die älteren Fenster des aufrufenden Nutzers, damit die Tabelle klein bleibt. Fremde Zeilen fasst sie nicht an. pgTAP-Tests weisen das nach.
- Gezählt wird nur direkt vor einem echten Abruf bei Tankerkönig. Cache-Treffer und der Mock-Modus zählen nicht, normales Suchen und Wechseln der Sorte stößt also kaum an das Limit.
- Fail-open: Fällt der Zähler aus (Datenbankfehler), loggt die Function den Fehler und ruft Tankerkönig trotzdem ab, wie beim Cache. In dieser Zeit ist der Key nicht geschützt. Wir nehmen das in Kauf, weil ein Ausfall des Zählers sonst alle Preise sperren würde.
- Im Übergabegespräch erklären können: warum nur Cache-Fehltreffer zählen, warum das Hochzählen in einer SQL-Anweisung atomar ist (parallele Aufrufe verlieren keine Zählung) und warum fail-open.

## Nachtrag 03.12.2026: globales Limit (#278)

### Kontext

Das Limit pro Nutzer schützt den gemeinsamen Key nur, solange jemand wenige Konten hat. Registrieren kann sich jeder ohne E-Mail-Bestätigung (`enable_confirmations = false`). Ein Skript mit vielen Konten käme auf tausende Tankerkönig-Abrufe pro Minute, der Key würde gesperrt und die Preise fielen für alle aus (Security-Befund aus #28).

### Optionen

- **A: globaler Zähler pro Minute über alle Nutzer** zusätzlich zum Limit pro Nutzer. Begrenzt die Abrufe direkt, egal wie viele Konten es gibt. Braucht eine kleine Tabelle.
- **B: E-Mail-Bestätigung in der Cloud einschalten.** Der eingebaute Mailversand von Supabase ist nur für Tests gedacht und stark begrenzt, wir bräuchten einen eigenen SMTP-Anbieter. Testzugänge für die Bewertung (#41) würden umständlicher. Wegwerf-Adressen bremsen ein Skript nur, eine Obergrenze für Abrufe gibt es damit nicht.
- **C: CAPTCHA bei der Registrierung.** Neue Abhängigkeit und ein externer Dienst, der Daten der Nutzer sieht, dazu mehr Oberfläche in der Registrierung. Macht jedes Konto teurer, begrenzt aber die Abrufe ebenfalls nicht.

### Entscheidung

Wir nehmen Option A, entschieden von @RoyaleLanze am 03.12.2026. B und C lassen sich später ergänzen, ersetzen aber keine Obergrenze. Ebenfalls von @RoyaleLanze entschieden:

- **10 echte Abrufe pro Minute über alle Nutzer** (`GLOBAL_RATE_LIMIT_PER_MINUTE`), bewusst vorsichtig. Eine Zahl für Apps nennt Tankerkönig nicht. Die Einleitung von creativecommons.tankerkoenig.de sagt wörtlich, die „Abfragefrequenz [ist] auf einen request/Minute beschränkt“, im selben Satz wie die Grenze von 25 km für die Umkreissuche. Für Apps steht dort nur „Requests on Demand – auf Useraktion“. Im schlimmsten Fall sind es 600 Abrufe pro Stunde.
- **Abgelaufene Einträge 24 Stunden aufbewahren** (`CACHE_RETENTION_MS`). Frisch bleibt ein Eintrag weiter 5 Minuten (`CACHE_TTL_MS`). Bisher löschte jeder erfolgreiche Abruf alles, was älter als die TTL war. Schon wenige aktive Konten ließen so den Rückgriff auf abgelaufene Einträge über dem Limit ins Leere laufen.
- **Fail-open auch für den globalen Zähler**, wie beim Zähler pro Nutzer.

### Konsequenzen

- Tabelle `price_rate_limit_global (window_start, count)`, geschützt wie `price_rate_limit`: RLS ohne Policy, `revoke all` für `anon` und `authenticated`, die Funktion `hit_price_rate_limit_global` darf nur die Service Role ausführen. Sie zählt atomar durch Konstruktion (`insert … on conflict do update`), lokal mit pgbench geprüft (20 parallele Verbindungen, 500 Aufrufe, Zähler 500). Sie löscht alle Fenster vor dem vorherigen. Das vorherige bleibt, damit eine verspätete Anfrage oder eine Instanz mit leicht nachgehender Uhr weiterzählt statt bei 1 neu anzufangen. pgTAP-Tests weisen Rechte, Zählen und Aufräumen nach.
- Gezählt wird erst, wenn das Limit pro Nutzer nicht überschritten ist. Wer über seinem eigenen Limit liegt, verbraucht also nicht das Kontingent der anderen. Umgekehrt zählt eine Anfrage, die am globalen Limit scheitert, trotzdem für das eigene Limit. Das ist gewollt, denn jeder Versuch nach einem Cache-Fehltreffer zählt. Cache-Treffer zählen weiterhin nicht.
- Weil beide Limits bei 10 liegen, kann schon ein einzelnes Konto das globale Kontingent einer Minute aufbrauchen. Dann bekommen alle Nutzer abgelaufene Preise aus der verlängerten Aufbewahrung, sonst 429 mit `Retry-After`. Der Key bleibt durch die globale Obergrenze geschützt. Für die Größe des Projekts nehmen wir das in Kauf.
- Restrisiko von fail-open: Treten unter Missbrauch Datenbankfehler auf, gehen Cache-Fehltreffer ungezählt an Tankerkönig. Ein Ausfall des Zählers soll aber nicht alle Preise sperren.
- Gerundete Suchpositionen werden jetzt frühestens nach 24 Stunden gelöscht statt nach 5 Minuten, und auch dann erst beim nächsten echten Abruf. Der Datenschutzhinweis („wird erst bei einer späteren Suche aufgeräumt“) stimmt weiter. Ein zeitgesteuertes Aufräumen (#177) muss die Aufbewahrungsdauer verwenden, nicht die TTL. Ist ein Eintrag von einem anderen Tag, nennt die App das Datum des Abrufs.
- Die App braucht keine Änderung, der Fehlercode bleibt `rateLimited`. Der bisherige Text („Du hast gerade viele Preise abgefragt …“) passt beim globalen Limit nur halb, ein allgemeinerer Text wäre eine kleine Folgeänderung in `src/locales/`.
- Im Übergabegespräch erklären können: warum ein Limit pro Konto allein nicht reicht (beliebig viele Konten), warum zuerst pro Nutzer und dann global gezählt wird, warum die globale Zeile trotz vieler gleichzeitiger Aufrufe keine Zählung verliert und warum TTL und Aufbewahrung zwei verschiedene Zeiten sind.
