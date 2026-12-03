import { screen } from "@testing-library/react-native";

import type { ChartBar } from "@/features/stats/logic/yearChart";
import { renderWithProviders } from "@/test/renderWithProviders";

import { YearBarChart } from "./YearBarChart";

const bars: ChartBar[] = [
  { month: "2026-01", value: 1749, mark: null },
  { month: "2026-02", value: null, mark: null },
];

describe("YearBarChart", () => {
  it("speaks a bar with the value in words, not as €/L", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="avgPricePerLiterTenthCents"
        selected={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByLabelText("Januar 2026: 1 Euro 74,9 Cent pro Liter.")).toBeTruthy();
    expect(screen.getByLabelText("Februar 2026: keine Betankung.")).toBeTruthy();
  });

  it("speaks a month without consumption as 'keine Daten'", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="consumptionMlPer100Km"
        selected={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByLabelText("Februar 2026: keine Daten.")).toBeTruthy();
  });
});
