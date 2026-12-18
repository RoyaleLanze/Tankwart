import { fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { PaperProvider } from "react-native-paper";

import type { ChartBar } from "@/features/stats/logic/yearChart";
import { lightTheme } from "@/lib/theme";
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

  it("is one adjustable element with a static label and the selected month as value", async () => {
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
    expect(chart.props.accessibilityLabel).toBe("Jahresdiagramm");
    expect(chart.props.accessibilityHint).toBe("Monat einstellbar");
    expect(chart.props.accessibilityValue).toEqual({
      text: "Januar 2026: 1 Euro 74,9 Cent pro Liter.",
    });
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

    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe(
      "Februar 2026: keine Daten.",
    );
  });

  it("has no value while no month is selected", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBeUndefined();
  });

  it("declares the increment and decrement actions with labels", async () => {
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected={null}
        average={null}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.getByRole("adjustable").props.accessibilityActions).toEqual([
      { name: "increment", label: "Nächster Monat" },
      { name: "decrement", label: "Vorheriger Monat" },
    ]);
  });

  it("announces the month at the end of the year, where the selection cannot move", async () => {
    const onSelect = jest.fn();
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected="2026-03"
        average={null}
        onSelect={onSelect}
      />,
    );

    await fireEvent(screen.getByRole("adjustable"), "accessibilityAction", {
      nativeEvent: { actionName: "increment" },
    });

    expect(onSelect).not.toHaveBeenCalled();
    expect(announce).toHaveBeenCalledWith(expect.stringContaining("März 2026"));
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

  it("clears the selection when the selected month is pressed again", async () => {
    const onSelect = jest.fn();
    await renderWithProviders(
      <YearBarChart
        bars={bars}
        metric="totalCents"
        selected="2026-03"
        average={null}
        onSelect={onSelect}
      />,
    );

    await fireEvent.press(screen.getByTestId("year-chart-month-2026-03", HIDDEN));

    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it("ignores TalkBack actions it does not know", async () => {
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

    await fireEvent(screen.getByRole("adjustable"), "accessibilityAction", {
      nativeEvent: { actionName: "activate" },
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("offers 'clear selection' to TalkBack only while a month is selected", async () => {
    const onSelect = jest.fn();
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const props = { bars, metric: "totalCents", average: null, onSelect } as const;
    const { rerender } = await renderWithProviders(<YearBarChart {...props} selected={null} />);
    expect(screen.getByRole("adjustable").props.accessibilityActions).toHaveLength(2);

    await rerender(
      <PaperProvider theme={lightTheme}>
        <YearBarChart {...props} selected="2026-01" />
      </PaperProvider>,
    );
    const chart = screen.getByRole("adjustable");
    expect(chart.props.accessibilityActions).toContainEqual({
      name: "clearSelection",
      label: "Auswahl aufheben",
    });

    await fireEvent(chart, "accessibilityAction", {
      nativeEvent: { actionName: "clearSelection" },
    });

    expect(onSelect).toHaveBeenCalledWith(null);
    expect(announce).toHaveBeenCalledWith("Auswahl aufgehoben");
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
      <PaperProvider theme={lightTheme}>
        <YearBarChart
          bars={bars}
          metric="totalCents"
          selected={null}
          average={null}
          onSelect={jest.fn()}
        />
      </PaperProvider>,
    );
    expect(screen.queryByText("Ø", HIDDEN)).toBeNull();
  });
});
