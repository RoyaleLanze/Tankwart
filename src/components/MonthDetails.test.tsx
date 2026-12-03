import { screen } from "@testing-library/react-native";

import type { MonthStats } from "@/features/stats/logic/period";
import { renderWithProviders } from "@/test/renderWithProviders";

import { MonthDetails } from "./MonthDetails";

const month: MonthStats = {
  month: "2026-12",
  refuelingCount: 1,
  totalCents: 7000,
  volumeMl: 40_000,
  distanceKm: 500,
  avgPricePerLiterTenthCents: 1750,
  consumptionMlPer100Km: null,
};

describe("MonthDetails", () => {
  it("speaks a missing value as 'keine Daten'", async () => {
    await renderWithProviders(<MonthDetails month={month} />);

    expect(screen.getByLabelText("Verbrauch: keine Daten")).toBeTruthy();
    expect(screen.getByLabelText("Ausgaben: 70,00 €")).toBeTruthy();
  });

  it("speaks the price label and value in words, not as Ø and €/L", async () => {
    await renderWithProviders(<MonthDetails month={month} />);

    expect(
      screen.getByLabelText("Durchschnittlicher Literpreis: 1 Euro 75,0 Cent pro Liter"),
    ).toBeTruthy();
    expect(screen.getByLabelText("Gefahrene Kilometer: 500 Kilometer")).toBeTruthy();
  });
});
