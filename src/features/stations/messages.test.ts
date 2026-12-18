import { formatFetchedAt } from "@/lib/format";

import { PRICES_ERROR_CODES, type StationsErrorCode } from "./logic/pricesErrors";
import type { StationSuggestion } from "./logic/stationSuggestion";
import {
  cheapestBadgeText,
  cheapestSpoken,
  priceGapSpoken,
  priceGapText,
  savingsSpoken,
  savingsText,
  stationsErrorText,
  suggestionHint,
} from "./messages";
import type { Station } from "./types";

const ALL_CODES: StationsErrorCode[] = [...PRICES_ERROR_CODES, "network", "unknown"];

const GENERIC = "Die Preise konnten nicht geladen werden. Versuche es später erneut.";
const NETWORK =
  "Keine Verbindung zum Server. Prüfe deine Internetverbindung und versuche es erneut.";

const ERROR_TEXTS: [StationsErrorCode, string][] = [
  ["methodNotAllowed", GENERIC],
  [
    "unauthorized",
    "Deine Anmeldung konnte nicht geprüft werden. Versuche es erneut oder melde dich ab und wieder an.",
  ],
  ["invalidInput", GENERIC],
  [
    "outsideGermany",
    "Preise gibt es nur für Tankstellen in Deutschland. Wähle einen Ort in Deutschland.",
  ],
  ["stationNotFound", "Diese Tankstelle wurde nicht gefunden."],
  ["missingApiKey", GENERIC],
  [
    "upstreamUnavailable",
    "Der Preisdienst Tankerkönig ist gerade nicht erreichbar. Versuche es gleich erneut.",
  ],
  ["rateLimited", "Gerade kommen zu viele Preisabfragen an. Versuche es in einer Minute erneut."],
  ["internalError", GENERIC],
  ["network", NETWORK],
  ["unknown", GENERIC],
];

describe("stationsErrorText", () => {
  it("covers every error code", () => {
    expect(ERROR_TEXTS.map(([code]) => code).sort()).toEqual([...ALL_CODES].sort());
  });

  it.each(ERROR_TEXTS)("says the right thing for %s", (code, expected) => {
    expect(stationsErrorText(code)).toBe(expected);
  });

  it("does not reveal setup details like the API key", () => {
    expect(stationsErrorText("missingApiKey")).toBe(stationsErrorText("unknown"));
  });
});

describe("highlight texts", () => {
  const savings = { cents: 200, reference: { name: "Shell", distanceMeters: 1_200 } };
  const NBSP = "\u00A0";

  it("names the detour in badge and spoken text only if it is counted", () => {
    expect(cheapestBadgeText("included")).toBe("Günstigste inkl. Umweg");
    expect(cheapestSpoken("included")).toBe("günstigste Tankstelle inklusive Umweg");
    for (const mode of ["unknown", "off"] as const) {
      expect(cheapestBadgeText(mode)).toBe("Günstigste");
      expect(cheapestSpoken(mode)).toBe("günstigste Tankstelle");
    }
  });

  it.each([
    ["included", "Spart 2,00 € inkl. Umweg ggü. Shell, 1,2 km", "inklusive Umweg gegenüber"],
    ["unknown", "Spart 2,00 € ggü. Shell, 1,2 km", "Verbrauch unbekannt"],
    ["off", "Spart 2,00 € ggü. Shell, 1,2 km", "weil Umweg einrechnen aus ist"],
  ] as const)(
    "builds shown and spoken savings from the same values (%s)",
    (mode, shown, spoken) => {
      expect(savingsText(savings, mode)).toBe(
        shown.replaceAll(" €", `${NBSP}€`).replace("1,2 km", `1,2${NBSP}km`),
      );
      expect(savingsSpoken(savings, mode)).toContain(spoken);
      expect(savingsSpoken(savings, mode)).toContain(`2,00${NBSP}€`);
      expect(savingsSpoken(savings, mode)).toContain(`1,2${NBSP}km`);
    },
  );
});

describe("price gap texts", () => {
  it("writes whole cents without a decimal", () => {
    expect(priceGapText(40)).toBe("+4\u00A0ct zum günstigsten geöffneten Preis");
    expect(priceGapSpoken(40)).toBe("4 Cent teurer als die günstigste geöffnete Tankstelle");
  });

  it("keeps the tenth of a cent with a comma", () => {
    expect(priceGapText(45)).toBe("+4,5\u00A0ct zum günstigsten geöffneten Preis");
    expect(priceGapSpoken(5)).toBe("0,5 Cent teurer als die günstigste geöffnete Tankstelle");
  });
});

const FETCHED_AT = new Date(2026, 11, 3, 9, 52);

describe("suggestionHint", () => {
  const hint = (suggestion: StationSuggestion) => suggestionHint(suggestion, "e5");
  const found = (
    prices: Partial<Station["pricesTenthCents"]>,
    approximate = false,
    isPriceFresh = true,
  ) =>
    hint({
      kind: "found",
      approximate,
      isPriceFresh,
      fetchedAt: FETCHED_AT,
      station: {
        id: "s",
        name: "Aral",
        brand: null,
        street: null,
        houseNumber: null,
        place: null,
        isOpen: true,
        distanceMeters: 840,
        pricesTenthCents: { e5: null, e10: null, diesel: null, ...prices },
      },
    });

  it("names station and distance neutrally if it sells the fuel", () => {
    expect(found({ e5: 1799 })).toEqual({
      text: "Vorgeschlagen: Aral, 840\u00a0m. Du kannst Tankstelle und Preis ändern.",
      isWarning: false,
    });
  });

  it("warns if the station has no price for the fuel", () => {
    const result = found({ diesel: 1699 });
    expect(result.text).toContain("Für Super E5 liegt hier kein Preis vor.");
    expect(result.isWarning).toBe(true);
  });

  it("names the fetch time and warns if the price is outdated", () => {
    const result = found({ e5: 1799 }, false, false);
    expect(result.text).toContain(`Der Preis (${formatFetchedAt(FETCHED_AT)}) ist nicht mehr`);
    expect(result.text).toContain("nicht übernommen");
    expect(result.isWarning).toBe(true);
  });

  it("puts the warnings before the advice that the user can change the values", () => {
    const { text } = found({ e5: 1799 }, true, false);
    const advice = text.indexOf("Du kannst Tankstelle und Preis ändern.");
    expect(text.indexOf("nicht übernommen")).toBeLessThan(advice);
    expect(text.indexOf("ungefähren Standort")).toBeLessThan(advice);
    expect(text.endsWith("Du kannst Tankstelle und Preis ändern.")).toBe(true);
  });

  it("has no outdated-price sentence if fresh or if the station has no price for the fuel", () => {
    expect(found({ e5: 1799 }, false, true).text).not.toContain("nicht übernommen");
    expect(found({ diesel: 1699 }, false, false).text).not.toContain("nicht übernommen");
  });

  it("adds the approximate location hint", () => {
    const result = found({ e5: 1799 }, true);
    expect(result.text).toContain("ungefähren Standort");
    expect(result.isWarning).toBe(true);
  });

  it("uses the price error text for a failed request", () => {
    expect(hint({ kind: "error", code: "rateLimited" }).text).toContain(
      stationsErrorText("rateLimited"),
    );
  });

  it("does not ask for a place outside Germany, the form has no place picker", () => {
    const { text } = hint({ kind: "error", code: "outsideGermany" });
    expect(text).toContain("Deutschland");
    expect(text).not.toContain("Wähle");
  });

  it("replaces the radius placeholder with the suggestion radius", () => {
    const { text } = hint({ kind: "none" });
    expect(text).toBe(
      "Im Umkreis von 2 km gibt es keine Tankstelle. Du kannst die Tankstelle auch von Hand eintragen.",
    );
    expect(text).not.toContain("{{");
  });

  it("sends a permanently denied permission to the settings", () => {
    const denied = (canAskAgain: boolean) =>
      hint({ kind: "location", problem: { kind: "denied", canAskAgain } }).text;
    expect(denied(false)).toContain(
      "Du hast den Standortzugriff blockiert. Erlaube ihn in den Einstellungen",
    );
    expect(denied(true)).toContain("Ohne deinen Standort können wir keine Tankstellen");
  });

  it("gives each location problem its own text and marks it as a warning", () => {
    const problems = [
      { kind: "denied", canAskAgain: true },
      { kind: "denied", canAskAgain: false },
      { kind: "unavailable" },
      { kind: "permissionError" },
    ] as const;
    const hints = problems.map((problem) => hint({ kind: "location", problem }));
    expect(new Set(hints.map((h) => h.text)).size).toBe(problems.length);
    expect(hints.every((h) => h.isWarning)).toBe(true);
  });

  it("has the exact text for an unavailable location and a failed permission query", () => {
    const text = (kind: "unavailable" | "permissionError") =>
      hint({ kind: "location", problem: { kind } }).text;
    expect(text("unavailable")).toContain("Dein Standort konnte nicht bestimmt werden.");
    expect(text("permissionError")).toContain(
      "Die Standortfreigabe konnte nicht abgefragt werden.",
    );
  });
});
