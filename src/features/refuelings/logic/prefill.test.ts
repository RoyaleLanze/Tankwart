import { createRefuelingFormSchema, defaultFormValues } from "./formSchema";
import {
  prefillFromStation,
  priceOriginOf,
  startValues,
  suggestStation,
  syncStationLink,
  unchangedPriceOrigin,
  type RefuelHereStation,
} from "./prefill";

const station: RefuelHereStation = {
  id: "st-1",
  name: "Aral",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
  fetchedAt: new Date("2026-11-30T09:52:00Z"),
};

const blank = defaultFormValues("2026-11-30");

describe("prefillFromStation", () => {
  it("fills station, address and the price of the vehicle's fuel", () => {
    expect(prefillFromStation(blank, station, "e10", ",")).toEqual({
      ...blank,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,749",
    });
  });

  it("writes the price with the separator of the UI language", () => {
    expect(prefillFromStation(blank, station, "e10", ".").pricePerLiter).toBe("1.749");
  });

  it("pads a price with trailing zeros to three decimals", () => {
    const round = { ...station, pricesTenthCents: { ...station.pricesTenthCents, e5: 1800 } };
    expect(prefillFromStation(blank, round, "e5", ",").pricePerLiter).toBe("1,800");
  });

  it("leaves the price empty if the station does not sell the fuel", () => {
    const withPrice = { ...blank, pricePerLiter: "1,500" };
    expect(prefillFromStation(withPrice, station, "diesel", ",").pricePerLiter).toBe("");
  });

  it("leaves the address empty if the station has none", () => {
    const noAddress = { ...station, street: null, houseNumber: null, place: null };
    expect(prefillFromStation(blank, noAddress, "e10", ",").stationAddress).toBe("");
  });
});

describe("prefillFromStation with a partial address", () => {
  it.each([
    ["no house number", { houseNumber: null }, "Hauptstraße, Dortmund"],
    ["no street and no number", { street: null, houseNumber: null }, "Dortmund"],
    ["no place", { place: null }, "Hauptstraße 12"],
    ["a number but no street", { street: null }, "Dortmund"],
  ])("writes the address with %s", (_case, missing, address) => {
    const partial = { ...station, ...missing };
    expect(prefillFromStation(blank, partial, "e10", ",").stationAddress).toBe(address);
  });
});

describe("a prefilled price at the limit of M4", () => {
  const schema = createRefuelingFormSchema({
    today: () => "2026-11-30",
    tankCapacityMl: 50_000,
    initialOdometerKm: 80_000,
    otherRefuelings: [],
  });

  function priceError(tenthCents: number) {
    const priced = { ...station, pricesTenthCents: { e5: null, e10: tenthCents, diesel: null } };
    const values = {
      ...prefillFromStation(blank, priced, "e10", ","),
      volumeLiters: "40",
      odometerKm: "80500",
    };
    const result = schema.safeParse(values);
    if (result.success) return undefined;
    return result.error.issues.find((issue) => issue.path[0] === "pricePerLiter")?.message;
  }

  it("is reported as out of range above 4,00 EUR when saving", () => {
    expect(priceError(4_001)).toBe("priceOutOfRange");
  });

  it("is accepted at 4,00 EUR", () => {
    expect(priceError(4_000)).toBeUndefined();
  });
});

describe("suggestStation", () => {
  const typed = { ...blank, stationName: "Alt", pricePerLiter: "1,699", note: "x" };
  const fresh = { station, isPriceFresh: true };
  const stale = { station, isPriceFresh: false };

  it("replaces station and price if fresh and sold, other fields stay", () => {
    expect(suggestStation(typed, fresh, "e5", ",")).toEqual({
      ...typed,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,799",
    });
  });

  it.each([
    ["the station does not sell the fuel", fresh, "diesel"],
    ["the price is outdated", stale, "e5"],
  ] as const)("keeps the price in the form if %s", (_reason, suggested, fuel) => {
    expect(suggestStation(typed, suggested, fuel, ",")).toEqual({
      ...typed,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
    });
  });

  it("leaves an empty price empty if outdated or not sold", () => {
    expect(suggestStation(blank, stale, "e5", ",").pricePerLiter).toBe("");
    expect(suggestStation(blank, fresh, "diesel", ",").pricePerLiter).toBe("");
  });
});

describe("startValues", () => {
  const draft = { ...blank, volumeLiters: "40", odometerKm: "84000", stationName: "Shell" };
  const base = { today: "2026-11-30", fuelType: "e10", separator: "," } as const;

  it("uses the draft without a station", () => {
    expect(startValues({ ...base, draft })).toEqual({ values: draft, isRestored: true });
  });

  it("uses empty values without station and draft", () => {
    expect(startValues({ ...base, draft: null })).toEqual({ values: blank, isRestored: false });
  });

  it("ignores a draft of another station: fresh form with station and price, no leaked fields", () => {
    const other = { ...draft, stationId: "st-9", stationName: "Shell", stationAddress: "Weg 1" };
    expect(startValues({ ...base, draft: other, station })).toEqual({
      values: prefillFromStation(blank, station, "e10", ","),
      isRestored: false,
    });
  });
});

describe("syncStationLink", () => {
  const linked = prefillFromStation(blank, station, "e10", ",");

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

describe("price origin of a prefilled price", () => {
  const prefilled = prefillFromStation(blank, station, "e10", ",");
  const origin = priceOriginOf(prefilled, station);

  it("names station, fetch time and the text that was put in", () => {
    expect(origin).toEqual({
      stationName: "Aral",
      fetchedAt: station.fetchedAt,
      priceText: "1,749",
    });
  });

  it("is null without a station or a price from it (the station sells no such fuel)", () => {
    expect(priceOriginOf(blank, undefined)).toBeNull();
    const withoutPrice = prefillFromStation(blank, station, "diesel", ",");
    expect(priceOriginOf(withoutPrice, station)).toBeNull();
  });

  it("stays while the price text is unchanged", () => {
    expect(unchangedPriceOrigin(origin, "1,749")).toBe(origin);
  });

  it("goes as soon as the price text differs or is cleared", () => {
    expect(unchangedPriceOrigin(origin, "1,74")).toBeNull();
    expect(unchangedPriceOrigin(origin, "")).toBeNull();
    expect(unchangedPriceOrigin(null, "1,749")).toBeNull();
  });

  it("compares the text, not the number: another separator counts as changed", () => {
    expect(unchangedPriceOrigin(origin, "1.749")).toBeNull();
  });
});
