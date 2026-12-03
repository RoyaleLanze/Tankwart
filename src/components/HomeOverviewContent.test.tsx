import { screen } from "@testing-library/react-native";

import { homeOverview, type HomeOverview } from "@/features/stats/logic/overview";
import type { MonthStats } from "@/features/stats/logic/period";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeOverviewContent } from "./HomeOverviewContent";

const month: MonthStats = {
  month: "2026-12",
  refuelingCount: 1,
  totalCents: 6762,
  volumeMl: 37_100,
  distanceKm: 517,
  avgPricePerLiterTenthCents: 1825,
  consumptionMlPer100Km: 5900,
};

describe("HomeOverviewContent", () => {
  it("says why the consumption and price tiles have no value", async () => {
    const overview = homeOverview([], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent overview={overview} latest={undefined} onOpenRefueling={jest.fn()} />,
    );

    expect(
      screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Noch zu wenige Daten"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Durchschnittlicher Literpreis in diesem Monat: Keine Betankung"),
    ).toBeTruthy();
    expect(screen.getByText("Ø-Preis (Monat)")).toBeOnTheScreen();
  });

  it("speaks the consumption and price tiles without the Ø sign when they have values", async () => {
    const overview: HomeOverview = {
      current: month,
      previous: { ...month, month: "2026-11", refuelingCount: 0 },
      costDifferenceCents: month.totalCents,
      averageConsumptionMlPer100Km: 5900,
    };
    await renderWithProviders(
      <HomeOverviewContent overview={overview} latest={undefined} onOpenRefueling={jest.fn()} />,
    );

    expect(screen.getByLabelText(/^Durchschnittsverbrauch der letzten 12 Monate: /)).toBeTruthy();
    expect(screen.getByLabelText(/^Durchschnittlicher Literpreis in diesem Monat: /)).toBeTruthy();
    expect(screen.getByText("Ø-Verbrauch (12 Monate)")).toBeOnTheScreen();
  });
});
