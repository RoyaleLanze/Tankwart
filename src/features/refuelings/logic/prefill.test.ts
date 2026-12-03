import { defaultFormValues } from "./formSchema";
import {
  prefillFromStation,
  startValues,
  suggestStation,
  suggestStationOnly,
  syncStationLink,
  type PrefillStation,
} from "./prefill";

const station: PrefillStation = {
  id: "st-1",
  name: "Aral",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
};

const blank = defaultFormValues("2026-11-30");

describe("prefillFromStation", () => {
  it("fills station, address and the price of the vehicle's fuel", () => {
    expect(prefillFromStation(blank, station, "e10")).toEqual({
      ...blank,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,749",
    });
  });

  it("pads a price with trailing zeros to three decimals", () => {
    const round = { ...station, pricesTenthCents: { ...station.pricesTenthCents, e5: 1800 } };
    expect(prefillFromStation(blank, round, "e5").pricePerLiter).toBe("1,800");
  });

  it("leaves the price empty if the station does not sell the fuel", () => {
    const withPrice = { ...blank, pricePerLiter: "1,500" };
    expect(prefillFromStation(withPrice, station, "diesel").pricePerLiter).toBe("");
  });

  it("leaves the address empty if the station has none", () => {
    const noAddress = { ...station, street: null, houseNumber: null, place: null };
    expect(prefillFromStation(blank, noAddress, "e10").stationAddress).toBe("");
  });
});

describe("suggestStation", () => {
  const typed = { ...blank, stationName: "Alt", pricePerLiter: "1,699", note: "x" };

  it("replaces station and price if the station sells the fuel, other fields stay", () => {
    expect(suggestStation(typed, station, "e5")).toEqual({
      ...typed,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,799",
    });
  });

  it("keeps the existing price if the station does not sell the fuel", () => {
    const result = suggestStation(typed, station, "diesel");
    expect(result.pricePerLiter).toBe("1,699");
    expect(result.stationName).toBe("Aral");
  });

  it("leaves the price empty if there is none and the station has none", () => {
    expect(suggestStation(blank, station, "diesel").pricePerLiter).toBe("");
  });
});

describe("suggestStationOnly", () => {
  it("takes the station but keeps the price in the form", () => {
    const typed = { ...blank, pricePerLiter: "1,699" };
    const result = suggestStationOnly(typed, station, "e5");
    expect(result.stationName).toBe("Aral");
    expect(result.stationId).toBe("st-1");
    expect(result.pricePerLiter).toBe("1,699");
  });
});

describe("startValues", () => {
  const draft = { ...blank, volumeLiters: "40", odometerKm: "84000", stationName: "Shell" };
  const base = { today: "2026-11-30", fuelType: "e10" } as const;

  it("uses the draft without a station", () => {
    expect(startValues({ ...base, draft })).toEqual({ values: draft, isRestored: true });
  });

  it("uses empty values without station and draft", () => {
    expect(startValues({ ...base, draft: null })).toEqual({ values: blank, isRestored: false });
  });

  it("ignores the draft with a station: fresh form with station and price", () => {
    expect(startValues({ ...base, draft, station })).toEqual({
      values: prefillFromStation(blank, station, "e10"),
      isRestored: false,
    });
  });
});

describe("syncStationLink", () => {
  const linked = prefillFromStation(blank, station, "e10");

  it("returns the same values while the name is unchanged", () => {
    expect(syncStationLink(linked, linked)).toBe(linked);
  });

  it("clears id and address when the name changes", () => {
    const renamed = { ...linked, stationName: "Shell", note: "x" };
    expect(syncStationLink(renamed, linked)).toEqual({
      ...renamed,
      stationId: null,
      stationAddress: "",
    });
  });

  it("brings id and address back when the name is typed back", () => {
    const cleared = { ...linked, stationId: null, stationAddress: "" };
    expect(syncStationLink(cleared, linked)).toEqual(linked);
  });

  it("ignores spaces around the name", () => {
    const padded = { ...linked, stationName: " Aral " };
    expect(syncStationLink(padded, linked)).toBe(padded);
  });

  it("keeps a cleared link cleared while the name stays different", () => {
    const cleared = { ...linked, stationName: "Shell", stationId: null, stationAddress: "" };
    expect(syncStationLink(cleared, linked)).toBe(cleared);
  });
});
