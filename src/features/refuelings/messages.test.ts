import type { SendErrorCode } from "./logic/sendError";
import { readable } from "@/lib/readableText";
import {
  deleteRefuelingTitle,
  refuelingErrorText,
  receiptErrorText,
  refuelingWarningText,
  SAVE_ERROR_TEXT,
  SAVE_REJECTED_TEXT,
  saveErrorText,
  sendFailureText,
  syncErrorText,
  UNKNOWN_ERROR_TEXT,
} from "./messages";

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

  it.each([
    ["odometerNotAbovePrevious:12345:", "Muss über 12.345 km liegen (letzte Betankung)."],
    ["odometerNotBelowNext::12345", "Muss unter 12.345 km liegen (nächste Betankung)."],
    [
      "odometerNotAbovePrevious:12345:12400",
      "Muss zwischen 12.345 km und 12.400 km liegen (benachbarte Betankungen).",
    ],
    [
      "odometerNotBelowNext:12345:12400",
      "Muss zwischen 12.345 km und 12.400 km liegen (benachbarte Betankungen).",
    ],
  ])("names the neighbour bounds of %s", (message, text) => {
    expect(readable(refuelingErrorText(message))).toBe(text);
  });

  it.each([
    [
      "odometerNotAbovePrevious",
      "Kilometerstand muss höher sein als bei der vorherigen Betankung.",
    ],
    ["odometerNotBelowNext", "Kilometerstand muss niedriger sein als bei der nächsten Betankung."],
    [
      "odometerNotAbovePrevious:abc:",
      "Kilometerstand muss höher sein als bei der vorherigen Betankung.",
    ],
  ])("falls back to the text without numbers for %s", (message, text) => {
    expect(refuelingErrorText(message)).toBe(text);
  });

  it("ignores bounds on a code that is not a neighbour error", () => {
    expect(refuelingErrorText("odometerBelowInitial:84000:85000")).toBe(
      refuelingErrorText("odometerBelowInitial"),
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

  it("tells the user to try again later after a rejection", () => {
    expect(saveErrorText("rejected")).toContain("später");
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

describe("syncErrorText", () => {
  const unknown = "Die Betankung konnte nicht gespeichert werden.";
  it.each([
    ["odometerDuplicateSameDay", refuelingErrorText("odometerDuplicateSameDay")],
    ["network", SAVE_ERROR_TEXT],
    ["rejected", SAVE_REJECTED_TEXT],
    ["gone", "Diese Betankung gibt es nicht mehr."],
    [
      "sessionExpired",
      "Die Betankung konnte nicht gesendet werden, weil deine Anmeldung abgelaufen ist.",
    ],
    ["foreignUser", unknown],
    // Retried without limit, so it never shows as failed; no own text.
    ["rateLimited", unknown],
    ["differs", "Für diese Betankung ist schon ein Eintrag mit anderen Werten gespeichert."],
    [null, unknown],
  ] as const satisfies readonly (readonly [SendErrorCode | null, string])[])(
    "%s -> %s",
    (code, text) => {
      expect(syncErrorText(code)).toBe(text);
    },
  );
});

describe("refuelingWarningText", () => {
  it("names the distance limit, formatted from the constant", () => {
    expect(readable(refuelingWarningText("distanceUnusuallyLarge"))).toBe(
      "Mehr als 2.000 km seit der letzten Betankung. Fehlt eine Betankung? Dann aktiviere ‚Vorherige Betankung nicht erfasst‘.",
    );
  });
});

describe("receiptErrorText", () => {
  it.each([
    ["upload", "network", "Foto nicht hochgeladen", "Internetverbindung"],
    ["upload", "receiptTooLarge", "Foto nicht hochgeladen", "zu groß"],
    ["upload", "rejected", "Foto nicht hochgeladen", "später"],
    ["upload", "receiptNotFound", "Foto nicht hochgeladen", "später"],
    ["remove", "network", "Foto nicht entfernt", "Internetverbindung"],
    ["remove", "receiptTooLarge", "Foto nicht entfernt", "später"],
    ["remove", "rejected", "Foto nicht entfernt", "später"],
    ["remove", "receiptNotFound", "Foto nicht entfernt", "später"],
  ] as const)("%s / %s names the action and the reason", (action, code, headline, reason) => {
    const text = receiptErrorText(action, code);
    expect(text).toContain(headline);
    expect(text).toContain(reason);
    // The refueling is saved in every case, and saving again is the way to retry.
    expect(text).toContain("Die Betankung ist gespeichert.");
    expect(text).toContain("Speichern");
  });
});

describe("sendFailureText", () => {
  it("asks for a new sign-in and to enter the refueling again when the session expired", () => {
    expect(sendFailureText("sessionExpired")).toBe(
      "Deine Anmeldung ist abgelaufen. Melde dich neu an und gib die Betankung dann noch einmal ein.",
    );
  });

  it("asks for a new sign-in and to enter the refueling again for another user", () => {
    expect(sendFailureText("foreignUser")).toBe(
      "Du bist nicht mit dem Konto angemeldet, mit dem du die Betankung begonnen hast. Melde dich neu an und gib sie dann noch einmal ein.",
    );
  });

  it("keeps the texts of the save error kinds", () => {
    expect(sendFailureText("network")).toBe(SAVE_ERROR_TEXT);
    expect(sendFailureText("rejected")).toBe(SAVE_REJECTED_TEXT);
    expect(sendFailureText("gone")).toBe(saveErrorText("gone"));
  });
});

describe("deleteRefuelingTitle", () => {
  it("names station and date", () => {
    expect(
      readable(deleteRefuelingTitle({ stationName: " Aral ", refueledOn: "2026-11-27" })),
    ).toBe("„Aral“ vom 27. November 2026 löschen?");
  });

  it("asks generically without a station name", () => {
    expect(deleteRefuelingTitle({ stationName: "  ", refueledOn: "2026-11-27" })).toBe(
      "Betankung löschen?",
    );
  });
});
