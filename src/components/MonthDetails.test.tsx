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
  it("shows nothing without a selected month", async () => {
    await renderWithProviders(<MonthDetails month={null} />);

    expect(screen.queryByRole("header")).toBeNull();
    expect(screen.queryByLabelText(/Ausgaben/)).toBeNull();
    expect(screen.queryByText(/Betankung/)).toBeNull();
  });

  it("speaks a missing consumption as 'keine Daten'", async () => {
    await renderWithProviders(<MonthDetails month={month} />);

    expect(screen.getByLabelText("Verbrauch: keine Daten")).toBeTruthy();
    expect(screen.getByLabelText("Ausgaben: 70,00 Euro")).toBeTruthy();
  });

  it("speaks the figures of a month without refueling as 'keine Betankung'", async () => {
    const empty: MonthStats = { ...month, refuelingCount: 0 };
    await renderWithProviders(<MonthDetails month={empty} />);

    expect(screen.getByLabelText("Ausgaben: keine Betankung")).toBeTruthy();
    expect(screen.getByLabelText("Gefahrene Kilometer: keine Betankung")).toBeTruthy();
    expect(screen.getByLabelText("Durchschnittlicher Literpreis: keine Betankung")).toBeTruthy();
  });

  it("speaks the price label and value in words, not as Ø and €/L", async () => {
    await renderWithProviders(<MonthDetails month={month} />);

    expect(
      screen.getByLabelText("Durchschnittlicher Literpreis: 1 Euro 75,0 Cent pro Liter"),
    ).toBeTruthy();
    expect(screen.getByLabelText("Gefahrene Kilometer: 500 Kilometer")).toBeTruthy();
  });
});
