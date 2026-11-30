import { defaultFormValues } from "./formSchema";
import { prefillFromStation, type PrefillStation } from "./prefill";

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

  it("replaces only station and price of a draft", () => {
    const draft = {
      ...blank,
      volumeLiters: "40",
      odometerKm: "84000",
      note: "Regen",
      isFullTank: false,
      stationId: null,
      stationName: "Shell",
      stationAddress: "Alt",
      pricePerLiter: "1,999",
    };
    expect(prefillFromStation(draft, station, "e10")).toEqual({
      ...draft,
      stationId: "st-1",
      stationName: "Aral",
      stationAddress: "Hauptstraße 12, Dortmund",
      pricePerLiter: "1,749",
    });
  });
});
