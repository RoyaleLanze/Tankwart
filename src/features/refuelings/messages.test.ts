import {
  refuelingErrorText,
  refuelingWarningText,
  SAVE_ERROR_TEXT,
  SAVE_REJECTED_TEXT,
  SAVE_SESSION_TEXT,
  saveErrorText,
  UNKNOWN_ERROR_TEXT,
} from "./messages";

// Units are joined with a non-breaking space; written as a normal space here for readability.
const readable = (text: string) => text.replace(/ /g, " ");

describe("refuelingErrorText", () => {
  it("names the price limits, formatted from the constants", () => {
    expect(readable(refuelingErrorText("priceOutOfRange"))).toBe(
      "Literpreis muss zwischen 0,50 € und 4,00 € liegen.",
    );
  });

  it("returns German text for a code", () => {
    expect(refuelingErrorText("odometerBelowInitial")).toBe(
      "Kilometerstand liegt unter dem Anfangsstand des Fahrzeugs.",
    );
  });

  it("has a text for a computed amount that breaks a rule", () => {
    expect(refuelingErrorText("computedAmountInvalid")).toBe(
      "Der berechnete Wert ist nicht plausibel. Prüfe die beiden eingegebenen Werte.",
    );
  });

  it.each(["Invalid input: expected number", "toString", ""])(
    "never shows an unknown message like %j to the user",
    (message) => {
      expect(refuelingErrorText(message)).toBe(UNKNOWN_ERROR_TEXT);
    },
  );
});

describe("saveErrorText", () => {
  it("mentions the internet connection only for a network failure", () => {
    expect(saveErrorText("network")).toBe(SAVE_ERROR_TEXT);
    expect(saveErrorText("rejected")).toBe(SAVE_REJECTED_TEXT);
    expect(saveErrorText("rejected")).not.toContain("Internet");
  });

  it("asks for a new sign-in after an ended session, without a network hint", () => {
    expect(saveErrorText("session")).toBe(SAVE_SESSION_TEXT);
    expect(saveErrorText("session")).toContain("Melde dich neu an");
    expect(saveErrorText("session")).not.toContain("Internet");
  });

  it("says the refueling is gone without a network hint or a rejection", () => {
    expect(saveErrorText("gone")).toBe("Diese Betankung gibt es nicht mehr.");
    expect(saveErrorText("gone")).not.toBe(SAVE_ERROR_TEXT);
    expect(saveErrorText("gone")).not.toBe(SAVE_REJECTED_TEXT);
  });

  it("names the missing station", () => {
    expect(refuelingErrorText("stationMissing")).toBe("Bitte die Tankstelle angeben.");
  });
});

describe("refuelingWarningText", () => {
  it("names the distance limit, formatted from the constant", () => {
    expect(readable(refuelingWarningText("distanceUnusuallyLarge"))).toBe(
      "Mehr als 2.000 km seit der letzten Betankung. Fehlt eine Betankung? Dann aktiviere ‚Vorherige Betankung nicht erfasst‘.",
    );
  });
});
