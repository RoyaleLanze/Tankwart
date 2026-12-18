import { fireEvent, screen } from "@testing-library/react-native";

import { historySections } from "@/features/refuelings/logic/history";
import type { ManufacturerComparison } from "@/features/stats/logic/manufacturerComparison";
import { homeOverview, type HomeOverview } from "@/features/stats/logic/overview";
import type { MonthStats } from "@/features/stats/logic/period";
import type { Refueling } from "@/features/refuelings/types";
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

function stationRefueling(id: string, refueledOn: string, odometerKm: number, stationName: string) {
  const entry: Refueling = {
    ...refueling({ id, refueledOn, odometerKm }),
    vehicleId: "v1",
    createdAt: `${refueledOn}T10:00:00Z`,
    receiptPath: null,
    stationName,
    stationId: null,
    stationAddress: null,
    note: null,
  };
  return entry;
}

describe("HomeOverviewContent", () => {
  it("says why the consumption and price tiles have no value", async () => {
    const overview = homeOverview([], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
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
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );

    expect(screen.getByLabelText(/^Durchschnittsverbrauch der letzten 12 Monate: /)).toBeTruthy();
    expect(screen.getByLabelText(/^Durchschnittlicher Literpreis in diesem Monat: /)).toBeTruthy();
    expect(screen.getByText("Ø-Verbrauch (12 Monate)")).toBeOnTheScreen();
    expect(screen.getByText("Strecke (Monat)")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Gefahrene Kilometer in diesem Monat: 517 Kilometer"),
    ).toBeTruthy();
  });

  describe("manufacturer comparison line", () => {
    const consumptionOverview: HomeOverview = {
      current: month,
      previous: { ...month, month: "2026-11", refuelingCount: 0 },
      costDifferenceCents: month.totalCents,
      averageConsumptionMlPer100Km: 6400,
      consumptionReason: "tooFewData",
    };
    const TILE = "Durchschnittsverbrauch der letzten 12 Monate: 6,4 Liter pro 100 Kilometer";

    async function renderWith(manufacturerComparison: ManufacturerComparison | null) {
      await renderWithProviders(
        <HomeOverviewContent
          overview={consumptionOverview}
          rangeKm={null}
          manufacturerComparison={manufacturerComparison}
          recent={[]}
          insights={undefined}
          bargains={undefined}
          onOpenRefueling={jest.fn()}
          onOpenHistory={jest.fn()}
        />,
      );
    }

    it("stands in its own line below the tiles and leaves the tile as it is", async () => {
      await renderWith({ kind: "above", differenceMl: 600 });
      expect(
        screen.getByText(/^Ø-Verbrauch 0,6.L\/.100.km über Herstellerangabe$/),
      ).toBeOnTheScreen();
      expect(
        screen.getByLabelText(
          "Durchschnittsverbrauch 0,6 Liter pro 100 Kilometer über Herstellerangabe",
        ),
      ).toBeTruthy();
      expect(screen.getByLabelText(TILE)).toBeTruthy();
    });

    it("still shows the line next to the no-value tile when the comparison is set", async () => {
      await renderWithProviders(
        <HomeOverviewContent
          overview={homeOverview([], 0, "2026-12-03")}
          rangeKm={null}
          manufacturerComparison={{ kind: "below", differenceMl: 400 }}
          recent={[]}
          insights={undefined}
          bargains={undefined}
          onOpenRefueling={jest.fn()}
          onOpenHistory={jest.fn()}
        />,
      );

      expect(
        screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Keine Betankung"),
      ).toBeTruthy();
      expect(
        screen.getByLabelText(
          "Durchschnittsverbrauch 0,4 Liter pro 100 Kilometer unter Herstellerangabe",
        ),
      ).toBeTruthy();
    });

    it("is left out without a comparison", async () => {
      await renderWith(null);
      expect(screen.getByLabelText(TILE)).toBeTruthy();
      expect(screen.queryByText(/Herstellerangabe/)).toBeNull();
    });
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
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText("Durchschnittsverbrauch der letzten 12 Monate: Noch zu wenige Daten"),
    ).toBeTruthy();
  });

  it("shows the range line with a range and leaves it out without one", async () => {
    const overview = homeOverview([], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        rangeKm={780}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: circa 780 Kilometer"),
    ).toBeTruthy();
    expect(screen.getByText("ca. 780 km")).toBeOnTheScreen();

    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );
    expect(screen.queryByLabelText(/^Geschätzte Reichweite/)).toBeNull();
  });

  it("says there is no refueling in 12 months when only older ones exist", async () => {
    const overview = homeOverview([refueling({ refueledOn: "2025-01-01" })], 0, "2026-12-03");
    await renderWithProviders(
      <HomeOverviewContent
        overview={overview}
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText(
        "Durchschnittsverbrauch der letzten 12 Monate: Keine Betankung in 12 Monaten",
      ),
    ).toBeTruthy();
    expect(screen.queryByLabelText(/^Geschätzte Reichweite/)).toBeNull();
  });

  it('leaves the "Zuletzt getankt" section out without refuelings', async () => {
    await renderWithProviders(
      <HomeOverviewContent
        overview={homeOverview([], 0, "2026-12-03")}
        rangeKm={null}
        manufacturerComparison={null}
        recent={[]}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={jest.fn()}
        onOpenHistory={jest.fn()}
      />,
    );

    expect(screen.queryByText("Zuletzt getankt")).toBeNull();
  });

  it('shows "Zuletzt getankt" with its rows and passes the callbacks through', async () => {
    const entries = historySections(
      [
        stationRefueling("a", "2026-11-20", 10_500, "Shell"),
        stationRefueling("b", "2026-12-02", 11_000, "Esso"),
      ],
      10_000,
    ).flatMap((section) => section.data);
    const onOpenRefueling = jest.fn();
    const onOpenHistory = jest.fn();
    await renderWithProviders(
      <HomeOverviewContent
        overview={homeOverview([], 0, "2026-12-03")}
        rangeKm={null}
        manufacturerComparison={null}
        recent={entries}
        insights={undefined}
        bargains={undefined}
        onOpenRefueling={onOpenRefueling}
        onOpenHistory={onOpenHistory}
      />,
    );

    expect(screen.getByRole("header", { name: "Zuletzt getankt" })).toBeOnTheScreen();
    expect(screen.getByText("Esso")).toBeOnTheScreen();
    expect(screen.getByText("Shell")).toBeOnTheScreen();

    fireEvent.press(screen.getByRole("button", { name: "Gesamten Verlauf anzeigen" }));
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("button", { name: /Esso/ }));
    expect(onOpenRefueling).toHaveBeenCalledWith("b");
  });
});
