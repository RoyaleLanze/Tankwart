import { fireEvent, screen } from "@testing-library/react-native";

import type { ChartBar } from "@/features/stats/logic/yearChart";
import { renderWithProviders } from "@/test/renderWithProviders";

import { YearBarChart } from "./YearBarChart";

const bars: ChartBar[] = [
  { month: "2026-01", value: 1749, mark: null },
  { month: "2026-02", value: null, mark: null },
  { month: "2026-03", value: 900, mark: null },
];
// The month targets are hidden from TalkBack on purpose.
const HIDDEN = { includeHiddenElements: true };

describe("YearBarChart", () => {
  // gifted-charts starts a real setTimeout (labelsAppear, 800 ms) on mount. Left running, it fires
  // after Jest tore the environment down (or inside another suite) and crashes the worker.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("is one adjustable element that speaks the selected month in words, not as €/L", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="avgPricePerLiterTenthCents"
        selected="2026-01"
        average={null}
        onSelect={jest.fn()}
      />,
    );

    const chart = screen.getByRole("adjustable");
    expect(chart.props.accessibilityLabel).toBe(
      "Jahresdiagramm. Gewählt: Januar 2026: 1 Euro 74,9 Cent pro Liter.",
    );
  });

  it("speaks a month without consumption as 'keine Daten'", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="consumptionMlPer100Km"
        selected="2026-02"
        average={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByRole("adjustable").props.accessibilityLabel).toContain(
      "Februar 2026: keine Daten.",
    );
  });

  it("explains how to select a month while none is selected", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByRole("adjustable").props.accessibilityLabel).toContain("Wische nach oben");
  });

  it("selects a month by pressing its target, also an empty one", async () => {
    const onSelect = jest.fn();
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={null}
        onSelect={onSelect}
      />,
    );

    await fireEvent.press(screen.getByTestId("year-chart-month-2026-02", HIDDEN));

    expect(onSelect).toHaveBeenCalledWith("2026-02");
  });

  it("selects the next and previous month by the increment and decrement actions", async () => {
    const onSelect = jest.fn();
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected="2026-02"
        average={null}
        onSelect={onSelect}
      />,
    );
    const chart = screen.getByRole("adjustable");

    await fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });

    expect(onSelect).toHaveBeenNthCalledWith(1, "2026-03");
    expect(onSelect).toHaveBeenNthCalledWith(2, "2026-01");
  });

  it("labels the average line with Ø only when there is an average", async () => {
    const { rerender } = await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={1200}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByText("Ø", HIDDEN)).toBeTruthy();

    await rerender(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={null}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.queryByText("Ø", HIDDEN)).toBeNull();
  });
});
