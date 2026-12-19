// German UI texts, grouped by area. This file is the source of truth for the key types
// (see src/lib/i18n.ts): a key that is not here is a type error.
export const de = {
  common: {
    cancel: "Abbrechen",
    delete: "Löschen",
    deleting: "Wird gelöscht …",
    edit: "Bearbeiten",
    save: "Speichern",
    back: "Zurück",
    settings: "Einstellungen",
    appName: "Tankwart",
    retry: "Erneut versuchen",
    pageNotFound: "Diese Seite gibt es nicht.",
    toHome: "Zur Startseite",
    refreshFailed: "Aktualisieren fehlgeschlagen. Du siehst den zuletzt geladenen Stand.",
    // Spoken text of a missing value (shown as a dash)
    noValue: "keine Daten",
    noRefuelingSpoken: "keine Betankung",
    // Short reasons below the dash of an empty key figure tile
    tooFewData: "Noch zu wenige Daten",
    noRefueling: "Keine Betankung",
    networkError:
      "Keine Verbindung zum Server. Prüfe deine Internetverbindung und versuche es erneut.",
  },
  format: {
    fetchedAt: "abgerufen um {{time}}",
    fetchedAtOn: "abgerufen am {{date}} um {{time}}",
    dayAndTime: "{{date}}, {{time}}",
    centPerLiter: "{{value}} Cent pro Liter",
    euroAndCentPerLiter_one: "{{euros}} Euro {{value}} Cent pro Liter",
    euroAndCentPerLiter_other: "{{euros}} Euro {{value}} Cent pro Liter",
    litersSpoken: "{{value}} Liter",
    euroSpoken: "{{value}} Euro",
    consumptionSpoken: "{{value}} Liter pro 100 Kilometer",
    costPerKmSpoken: "{{value}} Cent pro Kilometer",
    approxValue: "ca.\u00A0{{value}}",
    kmSpoken: "{{value}} Kilometer",
    approxKmSpoken: "circa {{value}} Kilometer",
    metersSpoken: "{{value}} Meter",
  },
  auth: {
    sessionUnreachable:
      "Der Server ist gerade nicht erreichbar. Deine Anmeldung bleibt erhalten. Prüfe deine Internetverbindung und versuche es erneut. Die App macht automatisch weiter, sobald die Verbindung wieder steht.",
    checking: "Anmeldung wird geprüft …",
    signOut: "Abmelden",
    signOutConfirmTitle: "Abmelden?",
    signOutConfirmMessage:
      "Wenn du dich abmeldest, gehen nicht gespeicherte Eingaben verloren, zum Beispiel eine angefangene Betankung.",
    signOutUnsent_one:
      "{{count}}\u00A0Betankung ist noch nicht gesendet und geht beim Abmelden verloren.",
    signOutUnsent_other:
      "{{count}}\u00A0Betankungen sind noch nicht gesendet und gehen beim Abmelden verloren.",
    signOutUnsentHint_one: "Brich ab und prüfe sie im Verlauf.",
    signOutUnsentHint_other: "Brich ab und prüfe sie im Verlauf.",
    signOutUnsentHintOffline_one:
      "Brich ab und warte auf eine Verbindung, dann wird sie automatisch gesendet.",
    signOutUnsentHintOffline_other:
      "Brich ab und warte auf eine Verbindung, dann werden sie automatisch gesendet.",
    signIn: "Anmelden",
    signUp: "Registrieren",
    modeGroup: "Anmelden oder registrieren",
    tagline: "Verbrauch tracken, günstig tanken",
    email: "E-Mail",
    password: "Passwort",
    showPassword: "Passwort anzeigen",
    hidePassword: "Passwort verbergen",
    dataInEu: "Deine Daten werden in der EU gespeichert.",
    privacyLink: "Datenschutzhinweis",
    signedInAs: "Angemeldet als",
    fieldErrors: {
      emailMissing: "Gib deine E-Mail-Adresse ein.",
      emailInvalid: "Diese E-Mail-Adresse ist ungültig.",
      passwordMissing: "Gib dein Passwort ein.",
      passwordTooShort: "Das Passwort braucht mindestens {{min}} Zeichen.",
      unknown: "Bitte prüfe deine Eingabe.",
    },
    serverErrors: {
      invalidCredentials: "E-Mail oder Passwort ist falsch.",
      alreadyRegistered: "Zu dieser E-Mail gibt es schon ein Konto. Melde dich an.",
      emailNotAccepted: "Diese E-Mail-Adresse wird nicht akzeptiert.",
      weakPassword: "Das Passwort ist zu schwach. Nutze mindestens {{min}} Zeichen.",
      rateLimited: "Zu viele Versuche. Warte kurz und versuche es dann erneut.",
      emailNotConfirmed: "Bestätige zuerst deine E-Mail-Adresse über den Link in der Mail.",
      unknown: "Das hat nicht geklappt. Versuche es später erneut.",
    },
  },
  settings: {
    deleteAccount: {
      action: "Konto löschen",
      title: "Konto löschen?",
      message:
        "Dein Konto wird endgültig gelöscht, mit allen Fahrzeugen, Betankungen und Belegfotos. Das lässt sich nicht rückgängig machen.",
      confirm: "Endgültig löschen",
      unsent_one:
        "{{count}}\u00A0Betankung ist noch nicht gesendet und geht beim Löschen verloren.",
      unsent_other:
        "{{count}}\u00A0Betankungen sind noch nicht gesendet und gehen beim Löschen verloren.",
      errors: {
        unauthorized: "Sitzung abgelaufen. Melde dich ab und wieder an, dann versuche es erneut.",
        deleteFailed:
          "Das Konto konnte nicht vollständig gelöscht werden. Einzelne Belegfotos können bereits fehlen. Versuche es erneut.",
        unknown: "Das hat nicht geklappt. Versuche es später erneut.",
        signOutFailed:
          "Das Konto ist gelöscht, aber das Abmelden hat nicht geklappt. Tippe erneut auf „Endgültig löschen“, um dich abzumelden.",
      },
    },
    account: "Konto",
    about: "Über",
    activeVehicle_one: "{{count}}\u00A0Fahrzeug · aktiv: {{name}}",
    activeVehicle_other: "{{count}}\u00A0Fahrzeuge · aktiv: {{name}}",
    version: "Version {{version}}",
    priceSource: "Preisdaten Tankerkönig.de / MTS-K · CC BY 4.0",
    location: {
      title: "Standort",
      access: "Standortzugriff",
      loading: "Standortzugriff wird geprüft …",
      error: "Der Standortzugriff konnte nicht gelesen werden.",
      status: {
        precise: "Genau, beim Verwenden erlaubt",
        approximate: "Ungefähr, beim Verwenden erlaubt",
        denied: "Nicht erlaubt",
        undetermined: "Noch nicht gefragt",
      },
      accessWithStatus: "Standortzugriff: {{status}}",
      undeterminedHint: "Die App fragt bei der ersten Tankstellensuche nach der Freigabe.",
      explanation:
        "Wird nur für die Tankstellensuche und den Tankstellenvorschlag bei einer Betankung genutzt, wenn du es auslöst. Gespeichert wird die Tankstelle, nicht deine Position.",
      openSettings: "Systemeinstellungen öffnen",
    },
  },
  privacy: {
    title: "Datenschutzhinweis",
    storage: {
      title: "Speicherung",
      body: "Wir speichern dein Konto, deine Fahrzeuge, deine Betankungen und die Fotos deiner Belege. Alles liegt bei Supabase in der EU.",
    },
    receipts: {
      title: "Belegfotos",
      body: "Die App kodiert jedes Foto neu, bevor sie es hochlädt. Dabei fallen Standort-Daten aus dem Foto weg.",
    },
    location: {
      title: "Standort",
      body: "Die App fragt deinen Standort nur ab, wenn du es auslöst. Sie tut das nie im Hintergrund. Für die Preissuche geht er an unseren Server. Der Server rundet ihn auf etwa 100 m, bevor er an Tankerkönig geht. Die gerundete Position bleibt als Zwischenspeicher-Schlüssel auf dem Server. Nach einer Stunde löscht der Server sie, sobald er das nächste Mal Preise bei Tankerkönig abruft. Sie ist nicht direkt mit deinem Konto verknüpft.",
    },
    prices: {
      title: "Gespeicherte Preise",
      body: "Die App speichert die zuletzt geladene Liste auf deinem Gerät: Tankstellen mit Preisen und Entfernungen, Abrufzeit und gesuchten Ort. Aus den Entfernungen lässt sich grob ablesen, wo du gesucht hast. Beim Abmelden wird alles gelöscht. So zeigt die App Preise auch ohne Netz.",
    },
    refuelings: {
      title: "Betankungen",
      body: "Bei einer Betankung speichern wir die Tankstelle. Deine Position speichern wir nicht.",
    },
  },
  tabs: {
    home: "Home",
    history: "Verlauf",
    stats: "Statistik",
    stations: "Tankstellen",
  },
  onboarding: {
    title: "Dein erstes Fahrzeug",
    subtitle: "Damit wir Verbrauch und Kosten pro Fahrzeug berechnen können.",
  },
  vehicles: {
    title: "Fahrzeuge",
    manage: "Fahrzeuge verwalten",
    add: "Fahrzeug hinzufügen",
    create: "Fahrzeug anlegen",
    editTitle: "Fahrzeug bearbeiten",
    loading: "Fahrzeuge werden geladen …",
    toList: "Zur Fahrzeugliste",
    closeMenu: "Menü schließen",
    options: "Optionen für {{name}}",
    active: "Aktiv",
    setActive: "Als aktiv setzen",
    setActiveFor: "{{name}} als aktives Fahrzeug setzen",
    activeFor: "{{name}} ist das aktive Fahrzeug",
    switcherLabel: "Aktives Fahrzeug: {{name}}. Fahrzeug wechseln",
    fuelTypes: { e5: "Super E5", e10: "Super E10", diesel: "Diesel" },
    errors: {
      nameMissing: "Gib einen Namen ein.",
      fuelTypeMissing: "Wähle einen Kraftstoff.",
      odometerMissing: "Gib den Kilometerstand ein.",
      odometerInvalid: "Gib den Kilometerstand als ganze Zahl ohne Punkt ein.",
      tankCapacityMissing: "Gib das Tankvolumen ein.",
      tankCapacityInvalid: "Das Tankvolumen muss eine Zahl größer als 0 sein.",
      consumptionInvalid: "Der Verbrauch muss eine Zahl größer als 0 sein.",
      valueTooLarge: "Der Wert ist zu groß.",
      unknown: "Bitte prüfe deine Eingabe.",
    },
    loadError:
      "Deine Fahrzeuge konnten nicht geladen werden. Prüfe deine Internetverbindung und versuche es erneut.",
    saveError:
      "Das Fahrzeug konnte nicht gespeichert werden. Prüfe deine Internetverbindung und versuche es erneut.",
    switchError:
      "Das Fahrzeug konnte nicht gewechselt werden. Prüfe deine Internetverbindung und versuche es erneut.",
    deleteError:
      "Das Fahrzeug konnte nicht gelöscht werden. Prüfe deine Internetverbindung und versuche es erneut.",
    deleteTitle: "„{{name}}“ löschen?",
    deleteMessage:
      "Alle Betankungen dieses Fahrzeugs werden mit gelöscht. Das lässt sich nicht rückgängig machen.",
    notFound: "Dieses Fahrzeug gibt es nicht mehr.",
    figures: {
      odometer: "Kilometerstand",
      average: "Ø-Verbrauch (gesamt)",
      averageSpokenLabel: "Durchschnittsverbrauch über alle Betankungen",
      loading: "Kennzahlen werden geladen …",
      error: "Kennzahlen konnten nicht geladen werden.",
      tooFewFullRefuelings: "Zu wenige Vollbetankungen",
      noCountedInterval: "Noch kein Intervall gewertet",
    },
    count_one: "{{count}}\u00A0Fahrzeug",
    count_other: "{{count}}\u00A0Fahrzeuge",
  },
  refuelings: {
    errors: {
      dateInvalid: "Bitte ein gültiges Datum angeben.",
      dateInFuture: "Datum darf nicht in der Zukunft liegen.",
      volumeMissing: "Bitte die Liter angeben.",
      volumeNotPositive: "Liter müssen größer als 0 sein.",
      volumeAboveTank: "Mehr Liter als in den Tank passen.",
      priceMissing: "Bitte den Literpreis angeben.",
      priceOutOfRange: "Literpreis muss zwischen {{min}} und {{max}} liegen.",
      totalMissing: "Bitte den Gesamtbetrag angeben.",
      totalNotPositive: "Gesamtbetrag muss größer als 0 sein.",
      odometerMissing: "Bitte den Kilometerstand angeben.",
      stationMissing: "Bitte die Tankstelle angeben.",
      valueTooLarge: "Wert ist zu groß.",
      odometerBelowInitial: "Kilometerstand liegt unter dem Anfangsstand des Fahrzeugs.",
      odometerNotAbovePrevious: "Kilometerstand muss höher sein als bei der vorherigen Betankung.",
      odometerNotBelowNext: "Kilometerstand muss niedriger sein als bei der nächsten Betankung.",
      odometerAbovePrevious: "Muss über {{min}} liegen (letzte Betankung).",
      odometerBelowNext: "Muss unter {{max}} liegen (nächste Betankung).",
      odometerBetween: "Muss zwischen {{min}} und {{max}} liegen (benachbarte Betankungen).",
      odometerDuplicateSameDay:
        "Am selben Tag gibt es schon eine Betankung mit diesem Kilometerstand.",
      computedAmountInvalid:
        "Der berechnete Wert ist nicht plausibel. Prüfe die beiden eingegebenen Werte.",
      amountsMissing: "Gib mindestens zwei der drei Werte ein.",
      unknown: "Bitte die Eingabe prüfen.",
    },
    loadError:
      "Deine Betankungen konnten nicht geladen werden. Prüfe deine Internetverbindung und versuche es erneut.",
    saveError:
      "Die Betankung konnte nicht gespeichert werden. Prüfe deine Internetverbindung und versuche es erneut.",
    saveRejected:
      "Die Betankung konnte nicht gespeichert werden. Prüfe deine Eingaben oder versuche es später noch einmal.",
    sendSessionExpired:
      "Deine Anmeldung ist abgelaufen. Melde dich neu an und gib die Betankung dann noch einmal ein.",
    sendForeignUser:
      "Du bist nicht mit dem Konto angemeldet, mit dem du die Betankung begonnen hast. Melde dich neu an und gib sie dann noch einmal ein.",
    savedNotice: "Betankung gespeichert",
    queuedNotice: "Gespeichert. Wird gesendet, sobald du online bist.",
    sync: {
      pending: "Noch nicht gesendet",
      failed: "Nicht gespeichert",
      pendingReason:
        "Die Betankung wird gesendet, sobald du online bist. Danach kannst du sie bearbeiten, löschen und ein Belegfoto hinzufügen.",
      sessionExpired:
        "Die Betankung konnte nicht gesendet werden, weil deine Anmeldung abgelaufen ist.",
      unknownError: "Die Betankung konnte nicht gespeichert werden.",
      correct: "Korrigieren",
      correctTitle: "Betankung korrigieren",
      resend: "Erneut senden",
      discard: "Verwerfen",
      discardTitle: "Betankung verwerfen?",
      discardMessage:
        "Die Betankung geht verloren, falls sie noch nicht angekommen ist. Das lässt sich nicht rückgängig machen.",
    },
    deletedNotice: "Betankung gelöscht",
    discardedNotice: "Betankung verworfen",
  },
  refuelingForm: {
    title: "Betankung erfassen",
    editTitle: "Betankung bearbeiten",
    date: "Datum",
    dateHint: "Tippe, um ein Datum zu wählen.",
    dateSpoken: "{{label}}, {{date}}",
    dateEmptySpoken: "{{label}}, kein Datum gewählt",
    dateErrorSpoken: "{{value}}. {{error}}",
    volume: "Liter",
    pricePerLiter: "Literpreis",
    total: "Gesamtbetrag",
    amountsHint: "Gib zwei der drei Werte ein, den dritten rechnet die App aus.",
    editAmountsHint:
      "Willst du einen Wert neu berechnen lassen, leere ihn. Die App rechnet ihn aus den anderen beiden.",
    computed: "Wird berechnet: {{value}}",
    computedAffix: "berechnet",
    priceOrigin: "Preis von {{station}}, {{when}}",
    priceOriginSpoken: "Preis von {{station}}, {{when}} Uhr",
    odometer: "Kilometerstand",
    lastOdometer: "Letzter Kilometerstand: {{km}}",
    initialOdometer: "Kilometerstand beim Anlegen: {{km}}",
    station: "Tankstelle",
    nearestStation: "Nächste Tankstelle",
    nearestStationHint: "Sucht die nächste Tankstelle und trägt sie ein",
    nearestStationLoading: "Tankstelle wird gesucht …",
    nearestStationFound: "Vorgeschlagen: {{name}}, {{distance}}.",
    nearestStationChangeable: "Du kannst Tankstelle und Preis ändern.",
    nearestStationNoPrice: "Für {{fuel}} liegt hier kein Preis vor.",
    nearestStationStalePrice:
      "Der Preis ({{fetchedAt}}) ist nicht mehr aktuell und wurde nicht übernommen. Bitte trage ihn selbst ein.",
    nearestStationNone: "Im Umkreis von {{radius}} km gibt es keine Tankstelle.",
    nearestStationOutsideGermany: "Preise gibt es nur für Tankstellen in Deutschland.",
    recentStation: "Zuletzt getankt bei {{name}}, als Tankstelle übernehmen",
    stationPicked: "Tankstelle {{name}} übernommen",
    typeFreely: "Du kannst die Tankstelle auch von Hand eintragen.",
    note: "Notiz (optional)",
    fullTank: "Vollgetankt",
    previousMissed: "Vorherige Betankung nicht erfasst",
    distanceWarning:
      "Mehr als {{distance}} seit der letzten Betankung. Fehlt eine Betankung? Dann aktiviere ‚$t(refuelingForm.previousMissed)‘.",
    previousMissedHint: "Dann zählt der Verbrauch für diesen Abschnitt nicht.",
    draftRestored: "Entwurf wiederhergestellt",
    draftDiscard: "Verwerfen",
    deleteTitle: "Betankung löschen?",
    // "„Aral“ vom 27. November 2026 löschen?"
    deleteTitleNamed: "„{{station}}“ vom {{date}} löschen?",
    deleteMessage:
      "Die Betankung wird dauerhaft gelöscht. Verbrauch und Statistik werden neu berechnet.",
    deleteFailedNetwork:
      "Die Betankung konnte nicht gelöscht werden. Prüfe deine Internetverbindung und versuche es erneut.",
    deleteFailedRejected:
      "Die Betankung konnte nicht gelöscht werden. Versuche es später noch einmal.",
    loading: "Betankungen werden geladen …",
    deleting: "Betankung wird gelöscht …",
    noVehicle: "Lege zuerst ein Fahrzeug an, dann kannst du Betankungen erfassen.",
    withoutStation: "Ohne Tankstelle erfassen",
    savedButDiffers:
      "Die Betankung wurde schon gespeichert, deine letzten Änderungen nicht. Bearbeite sie in der Liste.",
    notFound: "Diese Betankung gibt es nicht mehr.",
    noVehicleFound: "Es wurde kein Fahrzeug gefunden.",
    fabLabel: "Betankung erfassen",
  },
  refuelingDetail: {
    title: "Betankung",
    edit: "Betankung bearbeiten",
    delete: "Betankung löschen",
    date: "Datum",
    odometer: "Kilometerstand",
    volume: "Liter",
    pricePerLiter: "Literpreis",
    total: "Gesamtbetrag",
    kind: "Art",
    fullTank: "Vollbetankung",
    partialTank: "Teilbetankung",
    note: "Notiz",
    consumption: "Verbrauch",
    // "612 km mit 38,4 L"
    intervalBasis: "{{distance}} mit {{liters}}",
    // Over all intervals of the vehicle, unlike the 12-month average on Home.
    // "Durchschnitt aller Fahrten: 6,8 L/100 km"
    average: "Durchschnitt aller Fahrten: {{value}}",
    startLabel: "Startpunkt",
    start: "Das ist deine erste Vollbetankung. Ab hier wird der Verbrauch berechnet.",
    partial: "Der Verbrauch wird erst mit der nächsten Vollbetankung berechnet.",
    notCounted:
      "Davor fehlt eine Betankung, deshalb zählt dieser Abschnitt nicht für den Verbrauch.",
    receipt: "Beleg",
  },
  receipt: {
    title: "Beleg (optional)",
    take: "Foto aufnehmen",
    replace: "Ersetzen",
    remove: "Entfernen",
    replaceLabel: "Beleg ersetzen",
    removeLabel: "Beleg entfernen",
    undoRemove: "Rückgängig",
    undoRemoveLabel: "Rückgängig: Entfernen des Belegs",
    restored: "Beleg wiederhergestellt.",
    pendingHint: "Wird beim Speichern übernommen.",
    photoLabel: "Foto des Belegs",
    openFullscreen: "Beleg im Vollbild anzeigen",
    closeFullscreen: "Vollbild schließen",
    loading: "Foto wird geladen …",
    loadFailed: "Das Foto konnte nicht geladen werden.",
    cameraDenied:
      "Ohne Zugriff auf die Kamera kann die App kein Foto aufnehmen. Du kannst den Zugriff in den Einstellungen erlauben.",
    cameraMissing: "Die Kamera konnte nicht geöffnet werden. Versuche es noch einmal.",
    openSettings: "Einstellungen öffnen",
    cameraGranted: "Kamerazugriff erlaubt. Du kannst jetzt ein Foto aufnehmen.",
    offlineHint:
      "Ohne Internet kannst du kein Foto aufnehmen. Du kannst es später in der Betankung ergänzen.",
    offlineWithPhoto:
      "Ohne Internet kann das Foto nicht gespeichert werden. Entferne es, um jetzt zu speichern. Ergänzen kannst du es später in der Betankung.",
    offlineSaveBlocked:
      "Ohne Internet kann das Belegfoto nicht gespeichert werden. Entferne es unter „Beleg“ und speichere erneut.",
    uploadFailedNetwork:
      "Foto nicht hochgeladen. Die Betankung ist gespeichert. Prüfe deine Internetverbindung und tippe auf „Speichern“, um es erneut zu versuchen.",
    uploadFailedTooLarge:
      "Foto nicht hochgeladen, die Datei ist zu groß. Die Betankung ist gespeichert. Nimm ein neues Foto auf und tippe auf „Speichern“.",
    uploadFailedRejected:
      "Foto nicht hochgeladen. Die Betankung ist gespeichert. Tippe später noch einmal auf „Speichern“.",
    removeFailedNetwork:
      "Foto nicht entfernt. Die Betankung ist gespeichert. Prüfe deine Internetverbindung und tippe auf „Speichern“, um es erneut zu versuchen.",
    removeFailedRejected:
      "Foto nicht entfernt. Die Betankung ist gespeichert. Tippe später noch einmal auf „Speichern“.",
  },
  home: {
    loading: "Übersicht wird geladen …",
    empty:
      "Du hast noch keine Betankung erfasst. Lege die erste an, dann siehst du hier deine Ausgaben.",
    spending: "Ausgaben {{month}}",
    refuelingCount_one: "{{count}}\u00A0Betankung",
    refuelingCount_other: "{{count}}\u00A0Betankungen",
    // Spoken part of the hero for the bars, which TalkBack skips: "Vormonat November 2026: 182,40 Euro"
    previousMonthSpoken: "Vormonat {{month}}: {{amount}}",
    moreThanPreviousMonth: "{{amount}} mehr als im Vormonat",
    lessThanPreviousMonth: "{{amount}} weniger als im Vormonat",
    sameAsPreviousMonth: "Genauso viel wie im Vormonat",
    noPreviousMonth: "Im Vormonat hast du nicht getankt",
    consumption: "Ø-Verbrauch (12 Monate)",
    noRefuelingInWindow: "Keine Betankung in 12 Monaten",
    // TalkBack reads "Ø" as "Durchmesser" or not at all, so the tiles are spoken in full
    consumptionSpokenLabel: "Durchschnittsverbrauch der letzten 12 Monate",
    distance: "Strecke (Monat)",
    distanceSpokenLabel: "Gefahrene Kilometer in diesem Monat",
    price: "Ø-Preis (Monat)",
    priceSpokenLabel: "Durchschnittlicher Literpreis in diesem Monat",
    // Comparison line below the tiles; the amount is e.g. "0,6 L/100 km", the arrow icon is added by the component
    manufacturerSubject: "Ø-Verbrauch",
    // "Ø" is read badly, so the spoken sentence names the average in full
    manufacturerSubjectSpoken: "Durchschnittsverbrauch",
    aboveManufacturer: "{{subject}} {{amount}} über Herstellerangabe",
    belowManufacturer: "{{subject}} {{amount}} unter Herstellerangabe",
    equalManufacturer: "{{subject}} entspricht der Herstellerangabe",
    range: "Reichweite voller Tank",
    rangeSpokenLabel: "Geschätzte Reichweite mit vollem Tank",
    recent: "Zuletzt getankt",
    recentHistory: "Verlauf",
    recentHistoryLabel: "Gesamten Verlauf anzeigen",
  },
  export: {
    action: "Alle Betankungen als CSV exportieren",
    dialogTitle: "Betankungen als CSV teilen",
    columns: {
      date: "Datum",
      odometer: "Kilometerstand (km)",
      liters: "Liter (L)",
      pricePerLiter: "Preis pro Liter (EUR)",
      total: "Gesamtpreis (EUR)",
      fullTank: "Volltank",
      station: "Tankstelle",
      address: "Adresse",
    },
    yes: "ja",
    no: "nein",
    unavailable: "Teilen ist auf diesem Gerät nicht möglich.",
    failed: "Der Export hat nicht geklappt. Versuche es noch einmal.",
  },
  comparison: {
    title: "Monatsvergleich",
    loading: "Vergleich wird geladen …",
    empty:
      "Du hast noch keine Betankung erfasst. Lege die erste an, dann kannst du hier Monate vergleichen.",
    baseMonth: "Ausgangsmonat",
    currentMonth: "Vergleichsmonat",
    earlierMonth: "{{label}}, früherer Monat",
    laterMonth: "{{label}}, späterer Monat",
    avgPrice: "Ø-Literpreis",
    avgPriceSpokenLabel: "Durchschnittlicher Literpreis",
    spending: "Ausgaben",
    distance: "Gefahrene km",
    distanceSpokenLabel: "Gefahrene Kilometer",
    liters: "Getankte Liter",
    consumption: "Ø-Verbrauch",
    consumptionSpokenLabel: "Durchschnittsverbrauch",
    costPerKm: "Kosten pro km",
    // Difference of the Vergleichsmonat to the Ausgangsmonat
    more: "{{amount}} mehr",
    less: "{{amount}} weniger",
    same: "unverändert",
    noChange: "kein Vergleich möglich",
    // Spoken row: "Durchschnittlicher Literpreis: Oktober 2026 1 Euro 74,9 Cent pro Liter,
    // November 2026 1 Euro 71,2 Cent pro Liter, 3,7 Cent pro Liter weniger"
    rowLabel: "{{label}}: {{baseMonth}} {{base}}, {{currentMonth}} {{current}}, {{change}}",
    savings: "Ersparnis",
    extraCost: "Mehrkosten",
    savingsGained: "Im {{current}} hast du pro Liter weniger bezahlt als im {{base}}.",
    savingsLost: "Im {{current}} hast du pro Liter mehr bezahlt als im {{base}}.",
    savingsSame:
      "Kaum Unterschied beim durchschnittlichen Literpreis, keine nennenswerte Ersparnis.",
    savingsUnknown: "Für die Ersparnis brauchst du in beiden Monaten mindestens eine Betankung.",
  },
  history: {
    loading: "Verlauf wird geladen …",
    empty:
      "Du hast noch keine Betankung erfasst. Lege die erste an, dann erscheint hier dein Verlauf.",
    partial: "Teilbetankung",
    // Short form of "partial" in the details line: "34,4 L (Teil)"
    partialShort: "(Teil)",
    notCounted: "nicht gewertet",
    bargain: "Schnäppchen",
    bargainSpoken: "Schnäppchen, Literpreis unter dem Monatsdurchschnitt",
    trendBetter: "besser als im Schnitt",
    trendWorse: "schlechter als im Schnitt",
    trendEqual: "wie im Schnitt",
    best: "Bester Verbrauch",
    filters: {
      station: "Tankstelle",
      periodGroup: "Zeitraum",
      allStations: "Alle Tankstellen",
      period: { "3m": "3 Monate", "12m": "12 Monate", all: "Gesamter Zeitraum" },
      noMatch:
        "Mit diesen Filtern gibt es keine Betankungen. Ändere die Filter oder setze sie zurück.",
      reset: "Filter zurücksetzen",
    },
    itemHint: "Öffnet die Betankung",
    // Spoken label of a row: "Shell, 18. November, 42,5 Liter, 1 Euro 74,9 Cent pro Liter, 74,10 Euro"
    itemLabel: "{{station}}, {{date}}, {{liters}}, {{price}}, {{total}}",
    // A row not yet sent starts with its state: "Noch nicht gesendet: Shell, 18. November, …"
    itemLabelSync: "{{state}}: {{label}}",
    // Spoken label of a month header, in screen order: "November 2026: 112,69 Euro, 2 Betankungen, 66,8 Liter"
    monthLabel: "{{month}}: {{total}}, {{refuelings}}, {{liters}}",
  },
  yearChart: {
    loading: "Statistik wird geladen …",
    empty:
      "Du hast noch keine Betankung erfasst. Lege die erste an, dann erscheint hier deine Statistik.",
    metricGroup: "Kennzahl",
    distance: "km",
    distanceSpokenLabel: "Gefahrene Kilometer",
    spending: "Ausgaben",
    price: "Ø-Preis",
    priceSpokenLabel: "Durchschnittlicher Literpreis",
    consumption: "Verbrauch",
    // Spoken label of a bar: "März 2026: 182,40 Euro"
    barLabel: "{{month}}: {{value}}.",
    // The chart as one TalkBack element (adjustable): the value is the selected month
    chartLabel: "Jahresdiagramm",
    chartHint: "Monat einstellbar",
    nextMonth: "Nächster Monat",
    previousMonth: "Vorheriger Monat",
    clearSelection: "Auswahl aufheben",
    selectionCleared: "Auswahl aufgehoben",
    highest: "Höchster Monat: {{month}}",
    lowest: "Niedrigster Monat: {{month}}",
    // Header above the chart: "Ausgaben · 2026" or "Ausgaben · März 2026"
    headerTitle: "{{metric}} · {{period}}",
    averagePerMonth: "Ø {{value}} pro Monat",
    averagePerMonthSpoken: "Durchschnitt {{value}} pro Monat",
    averageOfYear: "Ø {{value}} im Jahr {{year}}",
    averageOfYearSpoken: "Durchschnitt {{value}} im Jahr {{year}}",
    // Label of the average line in the chart
    averageLine: "Ø",
    earlierYear: "Früheres Jahr",
    laterYear: "Späteres Jahr",
    // Labels of the year tiles carry the period (design-system.md → KpiTile)
    tileSpending: "Ausgaben {{year}}",
    tileDistance: "Gefahrene km {{year}}",
    tileDistanceSpokenLabel: "Gefahrene Kilometer {{year}}",
    tilePrice: "Ø-Literpreis {{year}}",
    tileConsumption: "Ø-Verbrauch {{year}}",
    tilePriceSpokenLabel: "Durchschnittlicher Literpreis {{year}}",
    tileConsumptionSpokenLabel: "Durchschnittsverbrauch {{year}}",
    compareMonths: "Monate vergleichen",
    refuelings_one: "{{count}}\u00A0Betankung",
    refuelings_other: "{{count}}\u00A0Betankungen",
  },
  stationCard: {
    open: "Geöffnet",
    closed: "Geschlossen",
    noPrice: "Kein Preis",
    noPriceSpoken: "kein Preis für diesen Kraftstoff",
    label: "{{name}}, {{place}}, {{price}}, {{state}}",
    hint: "Zeigt Preise, Öffnungszeiten und Route",
    cheapest: "Günstigste",
    cheapestSpoken: "günstigste Tankstelle",
    // "+4 ct zum günstigsten geöffneten Preis": the gap to the cheapest open station (#102).
    // "geöffneten" because closed stations, which may be cheaper, are in the list as well.
    priceGap: "+{{amount}}\u00A0{{unit}} zum günstigsten geöffneten Preis",
    priceGapSpoken: "{{amount}} Cent teurer als die günstigste geöffnete Tankstelle",
    cheapestDetour: "Günstigste inkl. Umweg",
    cheapestDetourSpoken: "günstigste Tankstelle inklusive Umweg",
    savings: "Spart {{amount}} inkl. Umweg ggü. {{name}}, {{distance}}",
    savingsSpoken: "spart {{amount}} inklusive Umweg gegenüber {{name}}, {{distance}} entfernt",
    savingsWithoutDetour: "Spart {{amount}} ggü. {{name}}, {{distance}}",
    savingsUnknownDetourSpoken:
      "spart {{amount}} gegenüber {{name}}, {{distance}} entfernt, ohne Umweg gerechnet, Verbrauch unbekannt",
    savingsDetourOffSpoken:
      "spart {{amount}} gegenüber {{name}}, {{distance}} entfernt, ohne Umweg gerechnet, weil Umweg einrechnen aus ist",
  },
  detour: {
    // Also shown while the refuelings load or failed, so it names no firmer reason.
    noteUnknown: "Ohne Umweg gerechnet (Verbrauch unbekannt).",
    noteOff: "Ohne Umweg gerechnet (Umweg einrechnen ist aus).",
  },
  stationDetail: {
    title: "Tankstelle",
    loading: "Tankstelle wird geladen …",
    prices: "Preise",
    noPrice: "nicht verfügbar",
    yourFuel: "Deine Sorte",
    openingHours: "Öffnungszeiten",
    // "06:00–22:00 Uhr" or "06:00–12:00, 14:00–22:00 Uhr"
    timeRange: "{{times}} Uhr",
    // Spoken with timeRange: "von 06:00 bis 12:00 und von 14:00 bis 22:00 Uhr"
    spokenRange: "von {{start}} bis {{end}}",
    spokenRangeJoin: " und ",
    // The day abbreviations of Tankerkönig's days text ("Mo-Fr"), see translateDays
    days: { mo: "Mo", di: "Di", mi: "Mi", do: "Do", fr: "Fr", sa: "Sa", so: "So" },
    wholeDay: "Rund um die Uhr geöffnet",
    noHours: "Keine Öffnungszeiten bekannt",
    specialHours: "Sonderöffnungszeiten",
    // Shown only, e.g. "18. Nov., 15:00 – 20. Nov., 18:00"; spoken via spokenRange and timeRange
    specialRange: "{{start}} – {{end}}",
    // Same day: "24. Dez., 06:00 – 14:00"; spoken "24. Dez., von 06:00 bis 14:00 Uhr"
    specialSameDay: "{{date}}, {{start}} – {{end}}",
    specialSameDaySpoken: "{{date}}, {{times}}",
    // Whole day: "24. Dez., ganztägig"; whole days: "24. Dez. – 26. Dez." (range key), spoken below
    specialAllDay: "{{date}}, ganztägig",
    specialAllDaysSpoken: "vom {{start}} bis {{end}}",
    specialNow: "Jetzt",
    closed: "Geschlossen",
    refuelHere: "Hier tanken",
    route: "Route",
    // Starts with the visible label (WCAG 2.5.3, label in name), then names the station.
    routeSpoken: "Route zu {{name}}",
    routeHint: "Öffnet die Karten-App",
    routeDismiss: "OK",
    routeFailed:
      "Die Route konnte nicht geöffnet werden. Installiere eine Karten-App und versuche es erneut.",
    costs: {
      title: "Kosten für {{fuel}}, Tankmenge {{share}}\u00A0%",
      titleGeneric: "Kosten",
      refill: "Tanken ({{volume}})",
      detour: "Anfahrt (ca. {{distance}}, hin und zurück)",
      detourSpoken: "Anfahrt (circa {{distance}}, hin und zurück)",
      total: "Gesamt",
      unavailable: {
        noRoute: "Die Kosten erscheinen, wenn du die Tankstelle aus der Liste öffnest.",
        noVehicle: "Die Kosten erscheinen, sobald du ein Fahrzeug angelegt hast.",
        fuelNotOffered: "{{fuel}} gibt es hier nicht, deshalb fehlen die Kosten.",
      },
    },
  },
  vehicleForm: {
    optionalSection: "Weitere Angaben (optional)",
    name: "Name",
    fuelType: "Kraftstoff",
    makeModel: "Marke und Modell",
    licensePlate: "Kennzeichen",
    consumption: "Verbrauch laut Hersteller",
    currentOdometer: "Aktueller Kilometerstand",
    currentOdometerHint: "Ab diesem Stand werden deine Strecken gezählt.",
    initialOdometer: "Kilometerstand beim Anlegen",
    initialOdometerHint:
      "Ab diesem Stand werden deine Strecken gezählt. Ändere ihn nur, wenn er falsch eingegeben wurde.",
    tankCapacity: "Tankvolumen",
    tankCapacityHint: "Damit prüft die App, ob die getankten Liter passen.",
    initialOdometerAboveRefueling:
      "Höchstens {{km}}: Das ist der Kilometerstand deiner ersten Betankung.",
    tankCapacityBelowRefueling: "Mindestens {{liters}}, damit deine größte Betankung hineinpasst.",
    loading: "Fahrzeugdaten werden geladen …",
    refuelingsLoadFailed:
      "Zum Prüfen deiner Änderungen brauchen wir deine Betankungen. Sie konnten nicht geladen werden. Prüfe deine Internetverbindung und versuche es erneut.",
  },
  stations: {
    priceSource: "Preisdaten: Tankerkönig.de / MTS-K (CC BY 4.0)",
    errors: {
      generic: "Die Preise konnten nicht geladen werden. Versuche es später erneut.",
      unauthorized:
        "Deine Anmeldung konnte nicht geprüft werden. Versuche es erneut oder melde dich ab und wieder an.",
      outsideGermany:
        "Preise gibt es nur für Tankstellen in Deutschland. Wähle einen Ort in Deutschland.",
      stationNotFound: "Diese Tankstelle wurde nicht gefunden.",
      upstreamUnavailable:
        "Der Preisdienst Tankerkönig ist gerade nicht erreichbar. Versuche es gleich erneut.",
      rateLimited: "Gerade kommen zu viele Preisabfragen an. Versuche es in einer Minute erneut.",
    },
    intro:
      "Finde die günstigste Tankstelle an deinem Standort oder an einem Ort deiner Wahl. Der Standort wird nur für diese Suche verwendet.",
    useLocation: "Meinen Standort verwenden",
    relocate: "Standort neu bestimmen",
    reload: "Erneut laden",
    openSettings: "Einstellungen öffnen",
    locating: "Standort wird bestimmt …",
    loading: "Preise werden geladen …",
    refresh: "Preise aktualisieren",
    refreshFailed: "Aktualisierung fehlgeschlagen, Preise von {{time}}",
    refreshFailedUnauthorized: "Anmeldung konnte nicht geprüft werden. Preise von {{time}}.",
    refreshFailedEmpty: "Aktualisierung fehlgeschlagen. Stand {{time}}: keine Treffer.",
    stored: {
      banner:
        "Keine neuen Preise. Gespeicherter Stand der Suche {{origin}}. Entfernungen gelten für diese Suche.",
      originDevice: "am damaligen Standort, {{radius}} km",
      originPlace: "um {{label}}, {{radius}} km",
    },
    empty: "Im Umkreis von {{radius}} km gibt es keine Tankstellen.",
    widenRadius: "Umkreis vergrößern",
    orderSummary: {
      price: "Günstigste geöffnete zuerst",
      distance: "Nächste zuerst",
      savings: "Größte Ersparnis inkl. Umweg zuerst",
      savingsNoDetour: "Größte Ersparnis zuerst",
    },
    filters: {
      fuel: "Kraftstoff",
      radius: "Umkreis",
      sort: "Sortierung",
      radiusOption: "{{radius}} km",
      tankShare: "Tankmenge",
      tankShareOption: "{{share}}\u00A0%",
      tankShareChip: "Tankmenge {{share}}\u00A0%",
      tankShareChipDetourOff: "Tankmenge {{share}}\u00A0% · ohne Umweg",
      tankShareSpoken: "Tankmenge: {{share}} Prozent, {{detour}}",
      detour: "Umweg einrechnen",
      detourOnSpoken: "Umweg wird eingerechnet",
      detourOffSpoken: "Umweg wird nicht eingerechnet",
      sortOption: {
        price: "Nach Preis",
        distance: "Nach Entfernung",
        savings: "Ersparnis",
      },
    },
    location: {
      denied: "Ohne deinen Standort können wir keine Tankstellen in deiner Nähe suchen.",
      deniedSettings:
        "Du hast den Standortzugriff blockiert. Erlaube ihn in den Einstellungen, um Tankstellen in deiner Nähe zu finden.",
      unavailable:
        "Dein Standort konnte nicht bestimmt werden. Schalte den Standort am Gerät ein und versuche es erneut.",
      permissionError:
        "Die Standortfreigabe konnte nicht abgefragt werden. Versuche es erneut oder prüfe die App-Berechtigungen in den Einstellungen.",
      // Appended to the problem on the station list, where the place field is above (not in the form).
      placeHint: "Du kannst oben auch einen Ort oder eine PLZ eingeben.",
      granted:
        "Danke, der Standort ist jetzt freigegeben. Tippe unten, um Tankstellen in deiner Nähe zu suchen.",
      searchNearby: "Tankstellen in der Nähe suchen",
      approximate:
        "Du hast nur den ungefähren Standort freigegeben. Entfernungen und Treffer sind deshalb ungenau.",
    },
    place: {
      label: "Ort oder PLZ",
      search: "Ort suchen",
      enter: "Ort eingeben",
      credit: "Ortsdaten: GeoNames (CC BY 4.0)",
      origin: "Tankstellen bei {{place}}",
      choose: "Welchen Ort meinst du?",
      moreHint: "Dein Ort ist nicht dabei? Gib PLZ und Ort ein.",
      problem: {
        tooShort: "Gib mindestens {{min}} Zeichen ein.",
        notFound: "Ort nicht gefunden. Versuche die PLZ.",
        loadError: "Die Ortsliste konnte nicht geladen werden. Versuche es erneut.",
      },
    },
  },
} as const;
