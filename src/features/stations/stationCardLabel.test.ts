import { stationCardLabel } from "./stationCardLabel";
import type { Station } from "./types";

const NBSP = " ";

const STATION: Station = {
  id: "s1",
  name: "Aral",
  brand: "ARAL",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  isOpen: true,
  distanceMeters: 800,
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
};
const BASE = `Aral, Hauptstraße 12, Dortmund, 800${NBSP}m, 1 Euro 74,9 Cent pro Liter, Geöffnet`;

describe("stationCardLabel", () => {
  it("is the plain base for a card without highlight or gap", () => {
    expect(stationCardLabel({ station: STATION, fuelType: "e10" })).toBe(BASE);
  });

  it("closes with the price gap", () => {
    expect(stationCardLabel({ station: STATION, fuelType: "e10", priceGap: 40 })).toBe(
      `${BASE}, 4 Cent teurer als die günstigste geöffnete Tankstelle`,
    );
  });

  it("opens with 'cheapest' and closes with the savings", () => {
    const reference = { name: "Shell", distanceMeters: 1_200 };
    const label = stationCardLabel({
      station: STATION,
      fuelType: "e10",
      cheapest: { savings: { cents: 200, reference }, detour: "included" },
    });
    expect(label).toBe(
      `günstigste Tankstelle inklusive Umweg, ${BASE}, spart 2,00${NBSP}€ inklusive Umweg gegenüber Shell, 1,2${NBSP}km entfernt`,
    );
  });

  it("says that the fuel has no price, and a closed station", () => {
    const label = stationCardLabel({
      station: { ...STATION, isOpen: false },
      fuelType: "diesel",
      priceGap: 40,
    });
    expect(label).toBe(
      `Aral, Hauptstraße 12, Dortmund, 800${NBSP}m, kein Preis für diesen Kraftstoff, Geschlossen, 4 Cent teurer als die günstigste geöffnete Tankstelle`,
    );
  });

  it("keeps the cheapest mark without savings and skips an unknown address", () => {
    const label = stationCardLabel({
      station: { ...STATION, street: null, houseNumber: null, place: null },
      fuelType: "e5",
      cheapest: { savings: null, detour: "off" },
    });
    expect(label).toBe(
      `günstigste Tankstelle, Aral, 800${NBSP}m, 1 Euro 79,9 Cent pro Liter, Geöffnet`,
    );
  });
});
