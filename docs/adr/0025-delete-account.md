# 0025 – Konto löschen über die Edge Function `delete-account`

- **Status:** Accepted
- **Datum:** 2026-12-17
- **Entscheider:** @SealJonny

## Kontext

NICE 7 (vorgezogen wegen Datenschutz): Ein Nutzer soll sein Konto in den Einstellungen selbst löschen können. Danach dürfen keine Zeilen und keine Belegfotos von ihm übrig sein.

- Die Datenbank löscht schon per Kaskade: `auth.users` → `profiles`, `vehicles` → `refuelings`, `price_rate_limit`.
- Belegfotos liegen im privaten Bucket `receipts` unter `<uid>/…` (ADR 0012). Die Kaskade erfasst sie nicht. Supabase verbietet außerdem, Objekte direkt per SQL aus `storage.objects` zu löschen, das geht nur über die Storage-API.
- Einen Nutzer aus `auth.users` löschen darf nur der Service-Role-Key. Der gehört nie in die App.
- Im Bucket können Fotos ohne Betankung liegen (zweites Gerät lädt während des Löschens hoch, Fahrzeug mit mehr als 1000 Betankungen gelöscht). Deshalb reicht es nicht, nur die Pfade aus `refuelings` zu löschen.

## Optionen

1. **Edge Function `delete-account` mit Service-Role:** Die Function prüft das JWT, listet den Ordner `receipts/<uid>/` über die Storage-API und löscht alles darin, dann löscht sie den Nutzer mit `auth.admin.deleteUser`. Die Kaskade erledigt die Tabellen.
   - Pro: erfüllt alle Kriterien, der Service-Role-Key bleibt ein Supabase-Secret (wie bei `prices`), mit Deno-Tests prüfbar.
   - Contra: eine zweite Edge Function, die deployt werden muss.
2. **Postgres-Funktion mit `security definer`:** Die App ruft per RPC eine Funktion auf, die `auth.users where id = auth.uid()` löscht.
   - Pro: kein zusätzliches Deployment.
   - Contra: Belegfotos bleiben liegen, weil SQL keine Storage-Objekte löschen darf. Das Akzeptanzkriterium ist damit nicht erfüllbar.

## Entscheidung

Wir nehmen **Option 1**.

Ablauf und Vertrag:
- `POST /functions/v1/delete-account`, ohne Body, mit dem JWT des Nutzers. Die Nutzer-ID kommt nur aus dem JWT, nie aus der Anfrage. So kann ein Nutzer nur sich selbst löschen.
- Antworten: `200 { "deleted": true }`, `410 { "error": "already_deleted" }` nur wenn das JWT gültig ist, der Nutzer aber laut Supabase Auth nicht mehr existiert (Fehlercode `user_not_found`), `401 { "error": "unauthorized" }` bei fehlendem, ungültigem oder abgelaufenem Token und jedem anderen Auth-Fehler, `405` für andere Methoden, `500 { "error": "delete_failed" }`.
- Reihenfolge: erst die Fotos, dann der Nutzer. Schlägt das Löschen der Fotos fehl, bleibt das Konto bestehen und der Nutzer kann es erneut versuchen. Andersherum blieben Fotos ohne Besitzer zurück, die niemand mehr löschen kann.
- Die App ruft die Function nur über `features/auth/api/`, zeigt vorher einen Bestätigungsdialog mit destruktivem Button (ADR 0013) und meldet sich danach ab. Dabei läuft dasselbe lokale Aufräumen wie beim Abmelden (Entwürfe nach ADR 0010, Cache, lokale Fotos nach ADR 0020, wartende Offline-Betankungen nach ADR 0023).
- Ohne Netz gibt es eine verständliche Fehlermeldung, gelöscht wird dann nichts.

## Konsequenzen

- Die Function muss in der Cloud deployt werden (`supabase functions deploy delete-account`), der Service-Role-Key steht dort automatisch als Secret bereit.
- Deno-Tests prüfen mit lokalem Supabase: nach dem Löschen keine Zeilen und keine Fotos des Nutzers, die Daten eines zweiten Nutzers bleiben unberührt, ohne gültiges JWT passiert nichts.
- Lädt ein zweites Gerät genau zwischen dem Löschen der Fotos und dem Löschen des Nutzers ein Foto hoch, bleibt es liegen. Das ist ein sehr kleines Zeitfenster und wird akzeptiert.
- Restrisiko ohne erneute Anmeldung (Security-Review, akzeptiert von @SealJonny am 17.12.2026): Wer ein gültiges Access-Token hat, etwa über ein entsperrtes Gerät, kann das Konto löschen. Das Risiko ist begrenzt, weil das Token nach einer Stunde abläuft, die Wirkung nur das eigene Konto trifft und die App vorher einen Bestätigungsdialog zeigt. Eine Passwortabfrage vor dem Löschen wäre die stärkere Alternative.
- Geht die Antwort `200` verloren und der Nutzer versucht es erneut, antwortet die Function mit `410 already_deleted`, weil der Nutzer nicht mehr existiert. Nur diese Antwort wertet die App wie einen Erfolg und meldet sich ab. Bei `401` zeigt sie einen Fehler, denn dann ist nur das Token ungültig oder Supabase Auth gestört, und die Daten sind noch da. Sie als gelöscht zu behandeln, würde den Nutzer abmelden, obwohl seine Daten bleiben (DSGVO).
- Die Function listet alle Dateien, bevor sie löscht. Bei sehr vielen Dateien könnte sie an das Zeitlimit stoßen. Die App legt aber nur `<uid>/<id>.jpg` ab, deshalb wird das akzeptiert.
- Im Gespräch erklären: warum eine Edge Function statt einer SQL-Funktion (Storage-API und Service-Role), warum die Nutzer-ID aus dem JWT kommt und warum erst die Fotos gelöscht werden.
