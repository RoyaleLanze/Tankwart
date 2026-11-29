// German UI texts, grouped by area. This file is the source of truth for the key types
// (see src/lib/i18n.ts): a key that is not here is a type error.
export const de = {
  common: {
    cancel: "Abbrechen",
    delete: "Löschen",
    retry: "Erneut versuchen",
  },
  refuelingForm: {
    title: "Betankung erfassen",
    editTitle: "Betankung bearbeiten",
    date: "Datum",
    dateHint: "Format: JJJJ-MM-TT",
    volume: "Liter",
    pricePerLiter: "Literpreis",
    total: "Gesamtbetrag",
    amountsHint: "Gib zwei der drei Werte ein, den dritten rechnet die App aus.",
    editAmountsHint:
      "Willst du einen Wert neu berechnen lassen, leere ihn. Die App rechnet ihn aus den anderen beiden.",
    computed: "Wird berechnet: {{value}}",
    computedAffix: "berechnet",
    odometer: "Kilometerstand",
    station: "Tankstelle",
    note: "Notiz (optional)",
    fullTank: "Vollgetankt",
    previousMissed: "Vorherige Betankung nicht erfasst",
    distanceWarning:
      "Mehr als {{distance}} seit der letzten Betankung. Fehlt eine Betankung? Dann aktiviere ‚$t(refuelingForm.previousMissed)‘.",
    previousMissedHint: "Dann zählt der Verbrauch für diesen Abschnitt nicht.",
    save: "Speichern",
    deleteTitle: "Betankung löschen?",
    deleteMessage:
      "Die Betankung wird dauerhaft gelöscht. Verbrauch und Statistik werden neu berechnet.",
    deleteFailedNetwork:
      "Die Betankung konnte nicht gelöscht werden. Prüfe deine Internetverbindung und versuche es erneut.",
    deleteFailedRejected:
      "Die Betankung konnte nicht gelöscht werden. Versuche es später noch einmal.",
    loading: "Betankungen werden geladen …",
    deleting: "Betankung wird gelöscht …",
    noVehicle: "Lege zuerst ein Fahrzeug an, dann kannst du Betankungen erfassen.",
    addVehicle: "Fahrzeug hinzufügen",
    savedButDiffers:
      "Die Betankung wurde schon gespeichert, deine letzten Änderungen nicht. Bearbeite sie in der Liste.",
    notFound: "Diese Betankung gibt es nicht mehr.",
    noVehicleFound: "Es wurde kein Fahrzeug gefunden.",
    toHome: "Zur Startseite",
    fabLabel: "Betankung erfassen",
  },
  stationCard: {
    open: "Geöffnet",
    closed: "Geschlossen",
    noPrice: "Kein Preis",
    noPriceSpoken: "kein Preis für diesen Kraftstoff",
    label: "{{name}}, {{place}}, {{price}}, {{state}}",
  },
  vehicleForm: {
    initialOdometerAboveRefueling:
      "Höchstens {{km}}: Das ist der Kilometerstand deiner ersten Betankung.",
    tankCapacityBelowRefueling: "Mindestens {{liters}}, damit deine größte Betankung hineinpasst.",
    loading: "Fahrzeugdaten werden geladen …",
    refuelingsLoadFailed:
      "Zum Prüfen deiner Änderungen brauchen wir deine Betankungen. Sie konnten nicht geladen werden. Prüfe deine Internetverbindung und versuche es erneut.",
  },
  stations: {
    intro:
      "Finde die günstigste Tankstelle in deiner Nähe. Dafür brauchen wir deinen Standort, er wird nur für diese Suche verwendet.",
    useLocation: "Meinen Standort verwenden",
    relocate: "Standort neu bestimmen",
    openSettings: "Einstellungen öffnen",
    locating: "Standort wird bestimmt …",
    loading: "Preise werden geladen …",
    empty: "Im Umkreis von {{radius}} km gibt es keine Tankstellen.",
    widenRadius: "Umkreis vergrößern",
    summary: "{{fuel}} · {{radius}} km Umkreis · {{order}}",
    orderSummary: {
      price: "günstigste geöffnete zuerst",
      distance: "nächste zuerst",
    },
    filters: {
      fuel: "Kraftstoff",
      radius: "Umkreis",
      sort: "Sortierung",
      radiusOption: "{{radius}} km",
      sortOption: {
        price: "Nach Preis",
        distance: "Nach Entfernung",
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
      approximate:
        "Du hast nur den ungefähren Standort freigegeben. Entfernungen und Treffer sind deshalb ungenau.",
    },
  },
} as const;
