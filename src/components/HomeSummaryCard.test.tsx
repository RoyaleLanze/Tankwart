import { screen } from "@testing-library/react-native";

import type { MonthStats } from "@/features/stats/logic/period";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeSummaryCard } from "./HomeSummaryCard";

const current: MonthStats = {
  month: "2026-12",
  refuelingCount: 1,
  totalCents: 6762,
  volumeMl: 43_200,
  distanceKm: 517,
  avgPricePerLiterTenthCents: 1825,
  consumptionMlPer100Km: 5900,
};
const previous: MonthStats = { ...current, month: "2026-11", refuelingCount: 2, totalCents: 4000 };
// The bars are hidden from TalkBack, so the queries must include hidden elements.
const hidden = { includeHiddenElements: true };
const noPrevious: MonthStats = { ...previous, refuelingCount: 0, totalCents: 0 };

describe("HomeSummaryCard", () => {
  it("shows the amount with count and liters, and both months as bars", async () => {
    await renderWithProviders(
      <HomeSummaryCard current={current} previous={previous} costDifferenceCents={2762} />,
    );

    expect(screen.getByText("Ausgaben Dezember 2026")).toBeOnTheScreen();
    expect(screen.getByText("1 Betankung")).toBeOnTheScreen();
    expect(screen.getByText("43,2 L")).toBeOnTheScreen();
    expect(screen.getByText("Dez.", hidden)).toBeOnTheScreen();
    expect(screen.getByText("Nov.", hidden)).toBeOnTheScreen();
    expect(screen.getByText("40,00 €", hidden)).toBeOnTheScreen();
    expect(screen.getByText("27,62 € mehr als im Vormonat")).toBeOnTheScreen();
  });

  it("speaks the previous month in the label of the one node", async () => {
    await renderWithProviders(
      <HomeSummaryCard current={current} previous={previous} costDifferenceCents={2762} />,
    );

    expect(
      screen.getByLabelText(
        "Ausgaben Dezember 2026: 67,62 Euro. 1 Betankung, 43,2 Liter. Vormonat November 2026: 40,00 Euro. 27,62 Euro mehr als im Vormonat",
      ),
    ).toBeTruthy();
  });

  it("has no bars without a refueling last month", async () => {
    await renderWithProviders(
      <HomeSummaryCard current={current} previous={noPrevious} costDifferenceCents={6762} />,
    );

    expect(screen.queryByText("Nov.", hidden)).toBeNull();
    expect(screen.getByText("Im Vormonat hast du nicht getankt")).toBeOnTheScreen();
  });
});
