# 0023 – Betankungen offline erfassen (TanStack-Persistenz, expo-network)

- **Status:** Accepted
- **Datum:** 2026-12-06
- **Entscheider:** @SealJonny

## Kontext

NICE 8 wird vorgezogen (#107): Eine neue Betankung lässt sich ohne Netz speichern. Sie erscheint sofort in Verlauf und Statistik mit dem Hinweis „wird synchronisiert“ und wird automatisch gesendet, sobald wieder Netz da ist, auch nach einem Neustart der App.

Bereits entschieden (@SealJonny, 26.11.2026, in #107):
- **Umfang:** nur neue Betankungen. Bearbeiten und Löschen brauchen weiter Netz und zeigen dann einen verständlichen Hinweis.
- **Weg:** TanStack Query offline (ADR 0008), keine lokale Datenbank mit eigenem Sync. Der Query-Cache bleibt die Single Source of Truth.

Vorarbeiten auf `main`:
- Die App erzeugt die ID einer Betankung (`src/lib/id.ts`, ADR 0017), einmal pro Formular.
- Die Mutation hat einen festen `mutationKey` und ihre `mutationFn` liegt per `setMutationDefaults` am `QueryClient` (`hooks/createRefuelingMutation.ts`). Eine Mutation ohne Screen kann also wieder laufen.
- Ein `23505` auf `refuelings_pkey` wird schon erkannt (`logic/saveError.ts`, `isAlreadySaved`). Dann wird die Zeile per RLS-gefiltertem `select` zurückgelesen und verglichen (`logic/retryDecision.ts`). Das passiert heute im Hook `useSaveRefueling`, also nur bei offenem Formular.

Hinweise aus Reviews (Kommentare in #107):
- Ein `23505` gilt nur dann als „bereits gespeichert“, wenn das Zurücklesen derselben ID einen Treffer liefert. Sonst würde eine Kollision mit einer fremden Zeile still als gespeichert gelten.
- Wartende Mutationen gehören zu einem Nutzer. Nach Abmelden oder Nutzerwechsel dürfen sie nicht unter dem neuen Nutzer laufen.
- `onlineManager` ist in React Native an keine Netzquelle angebunden. Die App gilt immer als online, eine Mutation pausiert also nie.
- Ein Belegfoto darf nur zu einer existierenden eigenen Betankung hochgeladen werden (Storage-Policy aus #279).

### Was die aktuelle Doku sagt (geprüft am 06.12.2026)

**TanStack Query 5.108.5**
- `@tanstack/react-query-persist-client` liefert `PersistQueryClientProvider`. Er stellt den Cache beim Start aus einem `Persister` wieder her, lässt Queries so lange warten (`useIsRestoring`) und speichert danach bei jeder Cache-Änderung, gedrosselt (`throttleTime`, Standard 1 s).
- `@tanstack/query-sync-storage-persister` ist **deprecated**. Die Doku verweist auf `@tanstack/query-async-storage-persister`. Dessen Storage-Typ erlaubt synchrone und asynchrone Methoden (`MaybePromise`), es funktioniert also mit beiden Varianten von expo-sqlite.
- Wiederhergestellt wird nur, was nicht älter als `maxAge` (Standard 24 h) ist und denselben `buster` hat. Sonst wird **alles** verworfen, auch wartende Mutationen.
- Standardmäßig werden nur erfolgreiche Queries und **pausierte** Mutationen gespeichert (`defaultShouldDehydrateMutation` prüft `isPaused`). Fehlgeschlagene Mutationen gehen also beim Neustart verloren, außer man speichert sie ausdrücklich mit (`shouldDehydrateMutation`).
- Eine Mutation ohne Beobachter wird nach `gcTime` (Standard 5 min) aus dem Cache entfernt, außer sie ist noch `pending`. Eine fehlgeschlagene Mutation ist also nach dem Verlassen des Screens nach 5 Minuten weg, sofern ihr `gcTime` nicht erhöht wird.
- Nach dem Wiederherstellen ruft man `queryClient.resumePausedMutations()` auf (z. B. in `onSuccess` des Providers). Das klappt nur, weil die `mutationFn` per `setMutationDefaults` vorher registriert ist. Funktionen lassen sich nicht speichern.
- Kommt das Netz zurück, setzt der `QueryClient` pausierte Mutationen selbst fort (`onlineManager`).
- `networkMode`: `online` (Standard) pausiert offline, ohne zu starten. `offlineFirst` startet einmal und pausiert nur die Wiederholungen.
- Die React-Native-Seite der TanStack-Doku zeigt zwei Netzquellen für `onlineManager.setEventListener`: `@react-native-community/netinfo` oder `expo-network` (`addNetworkStateListener` plus einmal `getNetworkStateAsync`).
- `@tanstack/react-query-persist-client@5.108.5` verlangt `@tanstack/react-query@^5.108.5`. Wir haben 5.108.4, es muss also mit angehoben werden (Patch-Version). Sonst gäbe es zwei Kopien von `query-core`.

**expo-network (SDK 58, empfohlene Version `~58.0.6`)**
- Offizielles Expo-Paket, in Expo Go enthalten, kein Config-Plugin. Auf reactnative.directory gepflegt (Score 90, New Architecture). Bringt die Android-Berechtigung `ACCESS_NETWORK_STATE` selbst mit (Normal-Berechtigung, keine Abfrage beim Nutzer).
- `NetworkState` hat `isConnected` und `isInternetReachable`. Auf Android ist `isInternetReachable` nur wahr, wenn das Netz von Android als funktionierend geprüft ist (`NET_CAPABILITY_VALIDATED`).

**@react-native-community/netinfo 12.0.1:** ebenfalls für SDK 58 gelistet und in Expo Go. Mehr Einstellungen (eigene Prüf-URL, Intervalle), Community-Paket, auf reactnative.directory Score 65, letzte Änderung Februar 2026.

**expo-sqlite (ADR 0010):** `localStorage` ist ein synchroner Wrapper um `SQLiteStorage` (Datenbank `ExpoSQLiteStorage`). Dieselbe Datenbank gibt es über `expo-sqlite/kv-store` auch asynchron (`getItem`, `setItem`, `removeItem` mit Promises). Beide passen auf den Storage-Typ des Async-Persisters. Keine neue Abhängigkeit.
- **Größe:** Anders als `localStorage` im Browser (5 MB) gibt es kein festes Limit, der Wert ist eine Zeile in SQLite. 200 Betankungen sind grob 100 KB JSON. Unkritisch.
- **Drosselung:** Jede Cache-Änderung schreibt den gesamten Cache als einen JSON-String. Die synchrone API blockiert dabei den JS-Thread. Deshalb `kv-store` (asynchron) und nur die nötigen Queries speichern.

## Optionen

1. **TanStack-Persistenz mit `expo-network`:** `PersistQueryClientProvider` mit `createAsyncStoragePersister` auf `expo-sqlite/kv-store`, Netzquelle `expo-network` für `onlineManager`.
   - Pro: genau der Weg aus der Entscheidung vom 26.11. und aus der TanStack-Doku. Wartende Einträge sind pausierte Mutationen, es gibt keinen zweiten Speicher. Netzquelle offiziell von Expo, in der empfohlenen Version zum SDK.
   - Contra: drei neue JS-Pakete und eine native Abhängigkeit (einmal `npm run android`). Die Regeln von TanStack (`maxAge`, `buster`, `gcTime`, was gespeichert wird) muss man kennen und erklären können.
2. **Wie 1, aber mit `@react-native-community/netinfo`:**
   - Pro: das Beispiel, das die TanStack-Doku zuerst zeigt. Mehr Stellschrauben (eigene Prüf-URL, Intervall).
   - Contra: Community-Paket statt Expo-Paket, die Stellschrauben brauchen wir nicht. Für unseren Zweck (online ja/nein) bringt es nichts zusätzlich.
3. **Eigene Warteschlange in `localStorage` ohne Persister:** Die App speichert offline erfasste Betankungen unter einem eigenen Schlüssel und sendet sie bei Netz selbst (Netzquelle wie in 1).
   - Pro: nur eine neue Abhängigkeit (`expo-network`), keine TanStack-Konzepte für Persistenz.
   - Contra: Die wartenden Einträge liegen außerhalb des Query-Caches, das widerspricht der Entscheidung vom 26.11. Senden, Fortsetzen nach dem Neustart, Status und Aufräumen bauen wir selbst nach. Mehr eigener Code, mehr Fehlerquellen, und der Verlauf startet nach einem Neustart ohne Netz trotzdem leer.

## Empfehlung

**Option 1.** Sie setzt die Entscheidung vom 26.11. mit offiziellen Bausteinen um und braucht am wenigsten eigenen Code. Option 2 ist gleichwertig, bringt aber nur ungenutzte Einstellungen und ist kein Expo-Paket. Option 3 baut nach, was TanStack schon kann.

Pakete (mit `npx expo install`, damit die Versionen zum SDK passen):

```
npx expo install @tanstack/react-query@^5.108.5 @tanstack/react-query-persist-client@^5.108.5 @tanstack/query-async-storage-persister@^5.108.5 expo-network
```

Ergibt `@tanstack/react-query` 5.108.5 (angehoben von 5.108.4), `@tanstack/react-query-persist-client` 5.108.5, `@tanstack/query-async-storage-persister` 5.108.5 und `expo-network` ~58.0.6. Nicht `@tanstack/query-sync-storage-persister` (deprecated).

## Umsetzung

**1. Netzquelle (`src/lib/onlineManager.ts`).** `onlineManager.setEventListener` mit `addNetworkStateListener` und einmal `getNetworkStateAsync`, wie im TanStack-Beispiel. Online heißt: `isConnected` und `isInternetReachable` ist nicht `false` (Detailfrage 2).

**2. Queries bleiben, wie sie sind.** Mit angebundenem `onlineManager` würden Queries offline pausieren statt scheitern. Dann zeigte ein Screen ohne Cache weder Laden noch Fehler, ein Rückschritt für M15. Deshalb `networkMode: "offlineFirst"` als Standard für Queries: Sie laufen einmal und scheitern offline wie heute (`retry: false`). Mutationen bleiben bei `online` und pausieren offline.

**3. Persister (`src/lib/queryPersister.ts`).**
- `createAsyncStoragePersister` auf `expo-sqlite/kv-store` mit eigenem Schlüssel.
- Gespeichert werden nur Queries, die man zum Erfassen ohne Netz braucht: `["vehicles"]`, `["activeVehicleId"]` und `["refuelings", <Fahrzeug>]`. Ohne die ersten beiden bleibt die App nach einem Neustart ohne Netz auf dem Fehlerbildschirm des Root-Layouts hängen (Hinweis: #107 nennt nur die Betankungen, die Fahrzeuge kommen dazu). Preise, Tankstellen und Beleg-URLs werden nicht gespeichert.
- Mutationen: alle pausierten (Standard) und zusätzlich die fehlgeschlagenen mit `CREATE_REFUELING_MUTATION_KEY`, damit „nicht gespeichert“ einen Neustart übersteht.
- `maxAge: Infinity`. Der Standard von 24 h würde wartende Betankungen still löschen, wenn die App zwei Tage nicht geöffnet wird. Veraltete Listen ersetzt der nächste Abruf mit Netz.
- `buster` ist eine benannte Konstante `PERSISTED_CACHE_VERSION`. Sie wird nur erhöht, wenn sich die gespeicherte Form ändert (z. B. der Typ `Refueling`). Ein erhöhter `buster` verwirft auch wartende Betankungen, deshalb nicht an die App-Version koppeln.
- `PersistQueryClientProvider` ersetzt `QueryClientProvider` in `src/app/_layout.tsx`.

**4. Senden ohne Formular (`api/` und `hooks/createRefuelingMutation.ts`).**
- Die Variablen bekommen die `userId` dazu.
- Die `mutationFn` prüft zuerst die Sitzung (`getSession`, kein Request). Gehört die Mutation einem anderen Nutzer oder gibt es keine Sitzung, sendet sie nicht und schlägt mit einem eigenen Code fehl. Die Mutation wird dann verworfen. Das ist nötig, weil TanStack pausierte Mutationen bei jedem Wechsel auf online fortsetzt, auch bevor das Root-Layout die Sitzung kennt.
- Das Zurücklesen bei `23505` auf `refuelings_pkey` zieht aus `useSaveRefueling` in die `mutationFn`. Nur wenn `getRefueling(id)` (RLS-gefiltert) eine Zeile findet, gilt der Insert als erfolgreich. „Gleiche Werte“ und „andere Werte“ (`decideRetry`) gelten dann beide als gespeichert, offline gibt es keine zweite Fassung. Findet das Zurücklesen nichts, bleibt es ein Fehler („vom Server abgelehnt“). Schlägt es mangels Netz fehl, ist es ein Netzfehler.
- Fehler werden in der `mutationFn` auf einen Code abgebildet (`odometerDuplicateSameDay`, `rejected`, `network`, `foreignUser`). Grund: Der Persister speichert JSON. Bei einem `Error` geht `message` verloren, und daraus liest `saveFieldError` heute die Constraint. Gespeichert wird also nur `{ code }`, den Text liefert `messages.ts` (ADR 0014).
- Kein `retry` bei Antworten des Servers. Bei Netzfehlern bis zu 3 Wiederholungen (Detailfrage 3). Ist das Gerät zwischendurch offline, pausiert TanStack die Wiederholung von selbst. Das ist sicher, weil die ID gleich bleibt und ein Duplikat beim Zurücklesen erkannt wird.
- `gcTime: Infinity` für diese Mutation, damit eine fehlgeschlagene Betankung nicht nach 5 Minuten verschwindet. Entfernt wird sie nur durch Erfolg, „Verwerfen“, „Korrigieren“ oder Abmelden.
- Erfolg lädt die Liste wie heute neu (`invalidateQueries`).

**5. Formular.**
- Bei Netz bleibt alles wie heute: `mutateAsync` abwarten, Fehler direkt am Feld.
- Ohne Netz (`onlineManager.isOnline()` ist `false`): `mutate` ohne Warten, neues Ergebnis `queued` in `SaveOutcome`, Entwurf löschen, zurück mit Snackbar „Gespeichert, wird synchronisiert, sobald du online bist“. Ein pausiertes `mutateAsync` würde nie zurückkehren.
- Validierung (M4) läuft gegen die Liste aus Cache und wartenden Einträgen (siehe 6). So prüfen sich zwei offline erfasste Betankungen auch gegenseitig (Kilometerstand). Der Server prüft beim Senden erneut.

**6. Anzeige: aus wartenden Mutationen abgeleitet, nicht kopiert.**
- `useRefuelings` verbindet die Server-Liste mit `useMutationState` (Filter: `CREATE_REFUELING_MUTATION_KEY`, Status `pending` oder `error`). Die reine Funktion `logic/mergePending.ts` fügt die Einträge ein, sortiert wie der Server (Datum, dann Kilometerstand absteigend) und setzt `syncState: "pending" | "failed"`. Ein Eintrag, dessen ID schon in der Server-Liste steht, wird nicht doppelt gezeigt. Home, Verlauf und Statistik nutzen `useRefuelings` schon, sie bekommen die Einträge ohne weitere Änderung.
- Kein `setQueryData` als optimistisches Update. Sonst stünde derselbe Eintrag zweimal im Cache (Liste und Mutation), und der Status „nicht gespeichert“ ließe sich nicht ableiten.
- Im Verlauf zeigt ein Eintrag Icon und Text („Wird synchronisiert“ bzw. „Nicht gespeichert“), nicht nur Farbe. Die Detailansicht blendet Bearbeiten, Löschen und Beleg aus und zeigt den Grund.

**7. Später fehlgeschlagen.** Der Eintrag bleibt mit „Nicht gespeichert“ und dem Text aus `messages.ts` sichtbar und hat zwei Aktionen:
- **Korrigieren:** öffnet das Formular für neue Betankungen mit diesen Werten und derselben ID (die Zeile gibt es ja nicht). Beim Speichern wird die alte Mutation entfernt.
- **Verwerfen:** mit Bestätigung, entfernt die Mutation (`mutationCache.remove`).
- Bei `network` (Wiederholungen aufgebraucht) zusätzlich **Erneut senden** mit denselben Variablen.

**8. Belegfoto: offline nicht möglich.** Der Upload braucht die gespeicherte Zeile (Storage-Policy aus #279). Die Fotos im App-Cache werden beim Start gelöscht (ADR 0020), ein Neustart würde sie also verlieren. Ohne Netz ist das Fotofeld deaktiviert, mit Hinweis „Belegfoto kannst du nach dem Synchronisieren hinzufügen“. Nach dem Senden geht das wie bei jeder Betankung über „Bearbeiten“.

**9. Abmelden und Nutzerwechsel.**
- Das Root-Layout leert beim Abmelden schon `queryClient.clear()`, das leert auch den Mutation-Cache. Zusätzlich wird der gespeicherte Cache gelöscht (`persister.removeClient()`), denn das gedrosselte Speichern könnte sonst den alten Stand noch einmal schreiben.
- Warten noch Betankungen, nennt der Abmelde-Dialog die Anzahl: „2 Betankungen sind noch nicht synchronisiert und gehen beim Abmelden verloren.“ (Detailfrage 4).
- Läuft die Sitzung offline ab, zeigt die App beim Kaltstart heute „Server nicht erreichbar“ (#111) und lässt nicht in die App. Die wartenden Einträge bleiben erhalten und werden gesendet, sobald die Sitzung erneuert ist. Erfassen geht in diesem Fall aber nicht (Detailfrage 1).

## Detailfragen

1. **Kaltstart offline mit abgelaufener Sitzung** (Access-Token älter als 1 h): (a) wie heute Fehlerbildschirm, Offline-Erfassen geht dann nur, wenn die App zuletzt vor weniger als einer Stunde mit Netz lief oder im Hintergrund weiterlief, **oder** (b) die App lässt mit gespeicherter Sitzung und gespeichertem Cache trotzdem hinein. (b) ist eine Änderung an der Auth-Logik (#111) und mehr Code. **Empfehlung: (a)** für #107, (b) bei Bedarf als eigenes Issue.
2. **Wann gilt das Gerät als online?** (a) nur `isConnected` (wie im TanStack-Beispiel), **oder** (b) zusätzlich `isInternetReachable !== false`. (b) erkennt WLAN ohne Internet (z. B. Hotspot mit Anmeldeseite) als offline. Ein Netz, das Android fälschlich nicht als geprüft meldet, gälte dann aber dauerhaft als offline. **Empfehlung: (b).**
3. **Wiederholen bei Netzfehlern:** (a) bis zu 3 Wiederholungen mit Wartezeit, nur bei Netzfehlern, **oder** (b) kein `retry`, sofort „Nicht gespeichert“ mit „Erneut senden“. Der Hinweis „kein stilles `retry`“ aus #119 galt dem Fall ohne Zurücklesen in der `mutationFn`. Mit dem Zurücklesen ist Wiederholen idempotent. **Empfehlung: (a).**
4. **Abmelden mit wartenden Einträgen:** (a) Warnung im Dialog, dann verwerfen, **oder** (b) Abmelden sperren, bis alles gesendet ist. (b) kann den Nutzer festsetzen, wenn ein Eintrag dauerhaft scheitert. **Empfehlung: (a).**
5. **Belegfoto offline:** wie oben ausgeschlossen, **oder** Foto in einen eigenen Ordner kopieren und nach dem Insert hochladen. Das wäre eine Änderung an ADR 0020 und eine eigene Warteschlange für Uploads. **Empfehlung: ausschließen.**
6. **Fahrzeuge mitspeichern:** wie oben (`vehicles`, `activeVehicleId`), sonst funktioniert ein Neustart ohne Netz nicht. **Empfehlung: ja.** Fahrzeug anlegen und wechseln bleibt online.

## Entscheidung

Entschieden von @SealJonny am 06.12.2026: **Option 1**, TanStack-Persistenz mit `createAsyncStoragePersister` auf `expo-sqlite/kv-store` und `expo-network` als Netzquelle, umgesetzt wie unter „Umsetzung“ beschrieben. Bei allen Detailfragen gilt die Empfehlung:

1. **Kaltstart offline mit abgelaufener Sitzung:** Der Fehlerbildschirm bleibt wie heute (#111). Wartende Einträge bleiben erhalten und werden gesendet, sobald die Sitzung erneuert ist.
2. **Online** heißt `isConnected` und `isInternetReachable !== false`.
3. **Bis zu 3 automatische Wiederholungen, nur bei Netzfehlern.** Das weicht bewusst vom Hinweis „kein stilles `retry`“ aus dem Review von #119 ab. Der Hinweis galt der damaligen Mutation, bei der das Zurücklesen nach `23505` im Formular-Hook lag: Eine Wiederholung innerhalb der Mutation wäre am Primärschlüssel gescheitert und als „abgelehnt“ gemeldet worden. Jetzt liest die `mutationFn` selbst zurück, eine Wiederholung mit derselben ID ist also idempotent. Antworten des Servers werden weiterhin nie wiederholt.
4. **Abmelden mit wartenden Einträgen:** Der Dialog warnt mit der Anzahl, danach werden sie verworfen.
5. **Belegfoto:** ohne Netz deaktiviert, nach dem Synchronisieren über „Bearbeiten“.
6. **`vehicles` und `activeVehicleId`** werden mitgespeichert. Fahrzeug anlegen und wechseln bleibt online.

Umgesetzt in vier PRs wie unter „Konsequenzen“ beschrieben.

## Konsequenzen

- Drei neue JS-Pakete, eine neue native Abhängigkeit (`expo-network`, einmal `npm run android`), `@tanstack/react-query` wird von 5.108.4 auf 5.108.5 angehoben. Keine Änderung am Datenmodell.
- Der Query-Cache liegt jetzt auch auf dem Gerät (unverschlüsselt, wie Sitzung und Entwurf nach ADR 0010). Gespeichert werden nur Fahrzeuge und Betankungen des angemeldeten Nutzers, beim Abmelden wird alles gelöscht.
- Neue Fehlerquelle: Ein erhöhter `buster` oder ein beschädigter Speicher verwirft wartende Betankungen. Der `buster` wird deshalb nur bei geänderter Form erhöht und im PR vermerkt.
- Queries laufen mit `offlineFirst`. Die bestehenden Fehlerzustände (M15) bleiben so, wie sie sind.
- Geschätzter Umfang rund 850 Zeilen inkl. Tests, in vier PRs:
  1. **Grundlage** (~180): Pakete, `onlineManager`, Persister, `PersistQueryClientProvider`, `offlineFirst`, Löschen beim Abmelden. Danach übersteht der Cache einen Neustart, sonst ändert sich nichts.
  2. **Senden** (~250): Variablen mit `userId`, Sitzungsprüfung, Zurücklesen und Fehlercodes in der `mutationFn`, `retry`/`gcTime`, Ergebnis `queued` im Formular, Fotofeld offline deaktiviert.
  3. **Anzeige** (~250): `logic/mergePending.ts` mit Jest-Tests, `useRefuelings` mit `useMutationState`, Kennzeichnung im Verlauf und in der Detailansicht, Validierung gegen die zusammengeführte Liste.
  4. **Fehlerfall** (~200): Korrigieren, Verwerfen, Erneut senden, Warnung beim Abmelden, dokumentierter manueller Emulator-Ablauf bzw. Maestro-Flow.
- Im Übergabegespräch erklären können: warum pausierte Mutationen statt eigener Warteschlange (eine Quelle der Wahrheit), warum `setMutationDefaults` nötig ist (Funktionen lassen sich nicht speichern), wie die Client-ID mit dem Zurücklesen bei `23505` Duplikate verhindert, warum „wird synchronisiert“ aus dem Mutation-Cache abgeleitet und nicht kopiert wird, und warum `maxAge` und `buster` wartende Einträge löschen können.

## Nachtrag 18.12.2026: Abgleich mit dem Code

Die Umsetzung weicht in fünf Punkten von „Umsetzung“ und „Entscheidung“ ab. Hier gilt der Code. Go von @SealJonny am 18.12.2026.

- **Andere Werte beim Zurücklesen:** Findet das Zurücklesen nach `23505` eine eigene Zeile mit anderen Werten, gilt der wartende Eintrag nicht als gespeichert, sondern scheitert mit dem Code `differs` und verlässt die Warteschlange. Die Liste zeigt dann die gespeicherte Zeile unter dieser ID. Nur gleiche Werte gelten als gespeichert.
- **Wiederholen:** Netzfehler werden ohne Obergrenze wiederholt, solange das Gerät online ist (offline pausiert TanStack). Ein Rate-Limit der Auth (HTTP 429, `over_request_rate_limit`, Code `rateLimited`) wird in der Warteschlange wie ein Netzfehler wiederholt, solange die Sitzung besteht. Läuft das Access-Token ab und scheitert seine Erneuerung an einem 429, beendet supabase-js die Sitzung selbst. Dann geht die Warteschlange verloren, wie beim Abmelden (Detailfrage 4). Das Formular zeigt dafür wie bei `sessionExpired` den Hinweis, sich neu anzumelden. Eine abgelaufene oder abgelehnte Sitzung (`sessionExpired`) wird höchstens zehnmal wiederholt (`MAX_SESSION_RETRIES`), danach bleibt der Eintrag als „Nicht gespeichert“ mit „Erneut senden“. Andere Antworten des Servers werden nie wiederholt.
- **Nach dem Senden:** Ein gesendeter Eintrag bleibt als „Noch nicht gesendet“ sichtbar, bis keine Liste im Cache ihn mehr vermissen kann: Die Liste wurde nach dem Insert neu geladen oder es ist keine im Cache. Bekannte Grenze: Scheitert dieses Neuladen, bleibt er im Arbeitsspeicher, bis eine geladene Liste seine ID enthält, nach einem Löschen auf einem anderen Gerät also bis zum Neustart. Startet die App danach offline neu, zeigt die gespeicherte Liste die Betankung bis zum nächsten Laden mit Netz nicht. Sie liegt auf dem Server, es geht nichts verloren.
- **Sitzungsprüfung:** `getSession` liest die gespeicherte Sitzung, ist aber nicht immer ohne Request. Ist das Access-Token abgelaufen, erneuert supabase-js es dabei über das Netz. Scheitert das mangels Netz, ist es ein Netzfehler, lehnt der Server ab, ist es `sessionExpired`.
- **Texte:** Statt „wird synchronisiert“ heißt der Zustand in der App „Noch nicht gesendet“, die Snackbar sagt „Gespeichert. Wird gesendet, sobald du online bist.“ „Nicht gespeichert“ bleibt.
