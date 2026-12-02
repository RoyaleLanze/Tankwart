import { formatKm } from "@/lib/format";
import { MAX_DB_INTEGER } from "@/lib/units";

import { FUEL_TYPES, vehicleSchema } from "./logic/vehicleSchema";
import {
  FUEL_TYPE_LABELS,
  UNKNOWN_ERROR_TEXT,
  deleteVehicleTitle,
  vehicleCountText,
  vehicleEditErrorMessage,
  vehicleErrorText,
} from "./messages";

describe("vehicleErrorText", () => {
  it("returns German text for a code", () => {
    expect(vehicleErrorText("tankCapacityMissing")).toBe("Gib das Tankvolumen ein.");
  });

  // The schema must only ever report our codes, never zod's raw messages.
  it.each([
    [{}],
    [{ name: null, fuelType: null, initialOdometerKm: null, tankCapacityLiters: null }],
    [{ initialOdometerKm: "x", tankCapacityLiters: "0", consumptionLitersPer100Km: "x" }],
    [{ initialOdometerKm: "9".repeat(400), tankCapacityLiters: "9".repeat(308) }],
  ])("has a text for every issue of %j", (input) => {
    const issues = vehicleSchema.safeParse(input).error?.issues ?? [];
    expect(issues.length).toBeGreaterThan(0);
    for (const issue of issues) {
      expect(vehicleErrorText(issue.message)).not.toBe(UNKNOWN_ERROR_TEXT);
    }
  });

  it("names the odometer limit of an edit error", () => {
    const message = vehicleEditErrorMessage({
      code: "initialOdometerAboveRefueling",
      limit: 84000,
    });
    expect(vehicleErrorText(message)).toBe(
      "Höchstens 84.000\u00A0km: Das ist der Kilometerstand deiner ersten Betankung.",
    );
  });

  it("names the tank limit of an edit error in liters", () => {
    const message = vehicleEditErrorMessage({ code: "tankCapacityBelowRefueling", limit: 50100 });
    expect(vehicleErrorText(message)).toBe(
      "Mindestens 50,1\u00A0L, damit deine größte Betankung hineinpasst.",
    );
  });

  it.each([
    "initialOdometerAboveRefueling",
    "initialOdometerAboveRefueling:",
    "tankCapacityBelowRefueling:abc",
  ])("does not show the edit code %j without a valid limit", (message) => {
    expect(vehicleErrorText(message)).toBe(UNKNOWN_ERROR_TEXT);
  });

  // The limit must be plain digits; the code must be one of ours (no prototype keys).
  it.each([
    "code: ",
    "code:1:2",
    "code:-5",
    "code:1e3",
    "code:0x10",
    "code:Infinity",
    "code:NaN",
    ":5",
    "unknown:5",
    "toString:1",
    "__proto__:1",
    "initialOdometerAboveRefueling: ",
    "initialOdometerAboveRefueling:1:2",
    "initialOdometerAboveRefueling:-5",
    "initialOdometerAboveRefueling:1e3",
    "initialOdometerAboveRefueling:0x10",
    "initialOdometerAboveRefueling:Infinity",
    "initialOdometerAboveRefueling:NaN",
    "initialOdometerAboveRefueling:1.5",
  ])("does not show the malformed message %j", (message) => {
    expect(vehicleErrorText(message)).toBe(UNKNOWN_ERROR_TEXT);
  });

  it.each([0, MAX_DB_INTEGER])("shows the limit %i of an edit error", (limit) => {
    const message = vehicleEditErrorMessage({ code: "initialOdometerAboveRefueling", limit });
    expect(vehicleErrorText(message)).toBe(
      `Höchstens ${formatKm(limit)}: Das ist der Kilometerstand deiner ersten Betankung.`,
    );
  });

  it.each(["Invalid input: expected number", "toString", ""])(
    "never shows an unknown message like %j to the user",
    (message) => {
      expect(vehicleErrorText(message)).toBe(UNKNOWN_ERROR_TEXT);
    },
  );
});

describe("FUEL_TYPE_LABELS", () => {
  it("names the fuel types in the order of the form", () => {
    expect(FUEL_TYPES.map((fuelType) => FUEL_TYPE_LABELS[fuelType])).toEqual([
      "Super E5",
      "Super E10",
      "Diesel",
    ]);
  });
});

describe("vehicleCountText", () => {
  it.each([
    [1, "1\u00A0Fahrzeug"],
    [2, "2\u00A0Fahrzeuge"],
    [0, "0\u00A0Fahrzeuge"],
  ])("%i → %s", (count, text) => {
    expect(vehicleCountText(count)).toBe(text);
  });
});

describe("deleteVehicleTitle", () => {
  it("quotes the name in a question", () => {
    expect(deleteVehicleTitle("Golf")).toBe("„Golf“ löschen?");
  });
});
