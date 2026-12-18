import { screen } from "@testing-library/react-native";

import type { PeriodStats } from "@/features/stats/logic/period";
import { renderWithProviders } from "@/test/renderWithProviders";

import { YearKpiTiles } from "./YearKpiTiles";

const total: PeriodStats = {
  refuelingCount: 2,
  totalCents: 10_000,
  volumeMl: 60_000,
  distanceKm: 800,
  avgPricePerLiterTenthCents: 1749,
  consumptionMlPer100Km: 6400,
};

const noValues: PeriodStats = {
  ...total,
  refuelingCount: 0,
  avgPricePerLiterTenthCents: null,
  consumptionMlPer100Km: null,
};

describe("YearKpiTiles", () => {
  it("speaks the average tiles without the Ø sign", async () => {
    await renderWithProviders(<YearKpiTiles year={2026} total={total} />);

    expect(screen.getByLabelText(/^Durchschnittlicher Literpreis 2026: /)).toBeTruthy();
    expect(screen.getByLabelText(/^Durchschnittsverbrauch 2026: /)).toBeTruthy();
    expect(screen.getByText("Ø-Literpreis 2026")).toBeOnTheScreen();
  });

  it("speaks the spending tile with 'Euro' instead of the € sign", async () => {
    await renderWithProviders(<YearKpiTiles year={2026} total={total} />);

    expect(screen.getByLabelText("Ausgaben 2026: 100,00 Euro")).toBeTruthy();
  });

  it("speaks the distance tile with the unit in words", async () => {
    await renderWithProviders(<YearKpiTiles year={2026} total={total} />);

    expect(screen.getByText("Gefahrene km 2026")).toBeOnTheScreen();
    expect(screen.getByLabelText("Gefahrene Kilometer 2026: 800 Kilometer")).toBeTruthy();
  });

  it("shows and speaks why a tile has no value", async () => {
    await renderWithProviders(<YearKpiTiles year={2026} total={noValues} />);

    expect(screen.getAllByText("Keine Betankung")).toHaveLength(4);
    expect(screen.getByLabelText("Ausgaben 2026: Keine Betankung")).toBeTruthy();
    expect(
      screen.getByLabelText("Durchschnittlicher Literpreis 2026: Keine Betankung"),
    ).toBeTruthy();
    expect(screen.getByLabelText("Durchschnittsverbrauch 2026: Keine Betankung")).toBeTruthy();
  });

  it("says there is too little data for the consumption of a year with refuelings", async () => {
    await renderWithProviders(
      <YearKpiTiles year={2026} total={{ ...total, consumptionMlPer100Km: null }} />,
    );

    expect(screen.getByText("Noch zu wenige Daten")).toBeOnTheScreen();
    expect(screen.getByLabelText("Durchschnittsverbrauch 2026: Noch zu wenige Daten")).toBeTruthy();
    expect(screen.queryByText("Keine Betankung")).not.toBeOnTheScreen();
  });
});
