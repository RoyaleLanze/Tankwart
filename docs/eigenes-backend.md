# App mit eigenem Supabase-Backend betreiben

Die APK aus der Abgabe spricht mit unserem Supabase-Projekt. Hier steht, wie man die App gegen ein eigenes, kostenloses Supabase-Projekt baut. Der App-Code bleibt dabei unverändert. Es ändern sich nur zwei Werte in `.env` und das, was man in sein Projekt einspielt.

Voraussetzungen wie im [Setup der README](../README.md#setup): Node.js 24, `npm install` im Repo-Root, Android-Emulator oder Gerät. Für den APK-Build braucht es außerdem JDK 17 und das Android SDK, beides bringt Android Studio mit. Die Befehle sind für bash bzw. WSL geschrieben.

## 1. Projekt anlegen

1. Auf https://supabase.com ein kostenloses Konto und ein neues Projekt anlegen. Region am besten in der EU, z. B. Frankfurt oder Irland.
2. Unter **Authentication → Sign In / Providers → Email** einstellen:
   - „Confirm email“ **aus**. Die App erwartet nach der Registrierung sofort eine Sitzung, eine Bestätigungsmail sieht sie nicht vor.
   - „Minimum password length“ auf **8**. Die App prüft dieselbe Länge.
   - Anonyme Anmeldung bleibt aus.
3. Unter **Project Settings → Data API** prüfen, dass neue Tabellen im Schema `public` automatisch freigegeben werden („Automatically expose new tables“ o. ä.). Die Migrationen verlassen sich auf die Standardrechte, die Supabase auf neue Tabellen vergibt, und schränken sie danach ein. Ist die Option aus, meldet die App nach der Registrierung nur Fehler (`permission denied`).

Diese Werte stehen für die lokale Instanz in `supabase/config.toml` unter `[auth]`. In der Cloud gelten sie erst, wenn man sie im Dashboard setzt.

## 2. CLI verbinden

Die Supabase CLI ist als devDependency installiert. Beide Befehle sind interaktiv und laufen im eigenen Terminal:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
```

Die `<project-ref>` steht im Dashboard unter **Project Settings → General → Project ID**. `link` fragt nach dem Datenbank-Passwort, das man beim Anlegen des Projekts vergeben hat.

## 3. Datenbank und Storage einspielen

```bash
npx supabase db push --remote
```

Damit landen alle Migrationen aus `supabase/migrations/` im Projekt: Tabellen, Row Level Security, Spaltenrechte, die Tabellen für Preis-Cache und Rate-Limit und der private Storage-Bucket `receipts` für Belegfotos mit seinen Policies. Ein Seed wird dabei nicht übertragen.

Kontrolle: `npx supabase migration list --remote` zeigt jede Migration in beiden Spalten (lokal und remote).

## 4. Edge Functions deployen

```bash
npx supabase functions deploy prices --use-api
npx supabase functions deploy delete-account --use-api
```

`--use-api` bündelt die Functions auf dem Server, Docker ist dafür nicht nötig. Klappt das nicht, gehen dieselben Befehle ohne `--use-api`, dann muss Docker laufen. `prices` holt die Spritpreise von Tankerkönig, `delete-account` löscht ein Konto samt Daten und Fotos. `SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY` stellt Supabase den Functions selbst bereit, die muss man nicht setzen.

Für die Preise gibt es zwei Wege. Beide werden im Dashboard unter **Edge Functions → Secrets** eingetragen:

| Secret                               | Wirkung                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| `TANKERKOENIG_API_KEY` = eigener Key | echte Preise. Den Key gibt es kostenlos unter https://creativecommons.tankerkoenig.de |
| `PRICES_MOCK` = `true`               | feste Beispielpreise, kein Key nötig                                                  |

Auch im Mock-Modus nimmt die Function nur Positionen in Deutschland an. Im Emulator also einen deutschen Standort setzen, z. B. Karlsruhe: `adb -s <serial> emu geo fix 8.4037 49.0069`.

## 5. App auf das eigene Projekt zeigen lassen

```bash
cp .env.example .env
```

In `.env` die beiden Werte aus **Project Settings → API Keys** bzw. **Data API** eintragen:

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Beide Werte sind öffentlich und dürfen in die App. Den Secret- bzw. Service-Role-Key **nie** in `.env` eintragen.

Zum Ausprobieren auf dem Emulator:

```bash
npm run android
```

Läuft Metro schon, nach dem Ändern der `.env` mit `npx expo start --clear` neu starten. Die Werte werden beim Bündeln fest eingebaut.

Für eine installierbare APK wie in der Abgabe:

```bash
E2E=0 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease)
```

`.env` muss dabei auf die https-URL des Projekts zeigen. Die APK liegt danach unter `android/app/build/outputs/apk/release/app-release.apk`. Sie ist mit dem Debug-Schlüssel von Android signiert. Einen EAS-Account braucht man nicht.

## 6. Konten und Beispieldaten

Konten legt man über **Registrieren** in der App an. Ohne Daten sind Verlauf und Statistik leer. Wer gefüllte Bildschirme sehen möchte, kann Beispieldaten einspielen:

1. In der App die Konten `pruefer-a@tankwart.example` und `pruefer-b@tankwart.example` registrieren (Passwort frei wählbar, mindestens 8 Zeichen). Das Skript kennt alternativ `nutzer-a@tankwart.local` und `nutzer-b@tankwart.local`.
2. Danach:

   ```bash
   npx supabase db query --remote --file supabase/seed/demo-data.sql
   ```

Konto A bekommt einen Golf und einen Corsa, Konto B einen Passat, jeweils mit Betankungen über rund 12 Monate bis kurz vor heute. Das Skript löscht vorher alle Fahrzeuge **dieser beiden Konten** und lässt andere Nutzer in Ruhe. Man kann es also später erneut ausführen, um die Daten auf das aktuelle Datum zu holen.

`supabase/seed/users.sql` gehört **nicht** in die Cloud. Es legt Konten mit einem öffentlich bekannten Passwort an und ist nur für die lokale Instanz gedacht.

## 7. Kurz prüfen

- Registrieren und Anmelden klappen, danach fragt die App nach dem ersten Fahrzeug.
- Eine Betankung lässt sich speichern und erscheint im Verlauf.
- Der Tab **Tankstellen** zeigt Preise. Kommt dort ein Fehler, im Dashboard unter **Edge Functions → prices → Logs** nachsehen. Meist fehlt das Secret oder der Standort liegt außerhalb Deutschlands.
- Kommt schon direkt nach der Registrierung ein Fehler, fehlen meist die Tabellenrechte (siehe Schritt 1, Data API).
- Ein Belegfoto lässt sich anhängen. Es liegt danach im Bucket `receipts` im Ordner der eigenen User-ID.

## Hinweise

- Ein kostenloses Supabase-Projekt pausiert nach etwa einer Woche ohne Zugriffe. Im Dashboard lässt es sich mit einem Klick wieder starten.
- Wer lieber ohne Cloud arbeitet: Mit Docker läuft das Backend auch lokal, siehe [Supabase lokal](../README.md#supabase-lokal) in der README.
