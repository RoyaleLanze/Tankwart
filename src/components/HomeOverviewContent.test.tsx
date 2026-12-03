import { screen } from "@testing-library/react-native";

import { homeOverview, type HomeOverview } from "@/features/stats/logic/overview";
import type { MonthStats } from "@/features/stats/logic/period";
import { refueling } from "@/features/stats/__fixtures__/statsFixture";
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
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={null}
        onOpenRefueling={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Keine Betankung"),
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
      consumptionReason: "tooFewData",
    };
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={null}
        onOpenRefueling={jest.fn()}
      />,
    );

    expect(screen.getByLabelText(/^Durchschnittsverbrauch der letzten 12 Monate: /)).toBeTruthy();
    expect(screen.getByLabelText(/^Durchschnittlicher Literpreis in diesem Monat: /)).toBeTruthy();
    expect(screen.getByText("Ø-Verbrauch (12 Monate)")).toBeOnTheScreen();
    expect(screen.getByText("km (Monat)")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Gefahrene Kilometer in diesem Monat: 517 Kilometer"),
    ).toBeTruthy();
  });

  it("says there is too little data for the consumption when the window has refuelings", async () => {
    const overview: HomeOverview = {
      ...homeOverview([], 0, "2026-12-03"),
      current: month,
      consumptionReason: "tooFewData",
    };
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={null}
        onOpenRefueling={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Noch zu wenige Daten"),
    ).toBeTruthy();
  });

  it("shows the range tile with a range and says why it is missing without one", async () => {
    const overview = homeOverview([], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={780}
        onOpenRefueling={jest.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: circa 780 Kilometer"),
    ).toBeTruthy();
    expect(screen.getByText("Reichweite voller Tank (Ø 12 Monate)")).toBeOnTheScreen();

    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={null}
        onOpenRefueling={jest.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: Keine Betankung"),
    ).toBeTruthy();
  });

  it("says there is no refueling in 12 months when only older ones exist", async () => {
    const overview = homeOverview([refueling({ refueledOn: "2025-01-01" })], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        latest={undefined}
        rangeKm={null}
        onOpenRefueling={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText(
        "Durchschnittsverbrauch der letzten 12 Monate: Keine Betankung in 12 Monaten",
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: Keine Betankung in 12 Monaten"),
    ).toBeTruthy();
  });
});
