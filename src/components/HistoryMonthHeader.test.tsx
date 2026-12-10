import { screen } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { LARGE_FONT_SCALE } from "@/lib/fontScale";
import { spacing } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HistoryMonthHeader } from "./HistoryMonthHeader";
import { RAIL_WIDTH, ROW_PADDING_LEFT } from "./TimelineRail";

const DEFAULT_WINDOW = Dimensions.get("window");

// The rail line is the first child of the header view.
function lineStyle() {
  const line = screen.getByRole("header").children[0];
  if (typeof line === "string") throw new Error("expected the rail line view as first child");
  return StyleSheet.flatten(line.props.style);
}

function summaryStyle() {
  return StyleSheet.flatten(screen.getByText(/2.*Betankungen/).props.style);
}

const PROPS = { month: "2026-11", refuelingCount: 2, volumeMl: 66800, totalCents: 11269 } as const;

describe("HistoryMonthHeader", () => {
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

  it("shows the month as a pill, total, count and liters on the right", async () => {
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={3}
        volumeMl={112500}
        totalCents={18240}
        isFirst
      />,
    );

    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByText(/182,40.*€/)).toBeTruthy();
    expect(screen.getByText(/3.*Betankungen.*112,5.*L/)).toBeTruthy();
  });

  it("is one header element that speaks month, count, liters and total without separators", async () => {
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={2}
        volumeMl={66800}
        totalCents={11269}
        isFirst={false}
      />,
    );

    const header = screen.getByRole("header");
    expect(header.props.accessibilityLabel).toBe(
      "November 2026: 2\u00A0Betankungen, 66,8 Liter, 112,69\u00A0€",
    );
  });

  it("breaks after the total instead of before a separator at a large font", async () => {
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_FONT_SCALE } });
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={2}
        volumeMl={66800}
        totalCents={11269}
        isFirst={false}
      />,
    );

    expect(screen.getByText(/2.*Betankungen.*66,8.*L/).props.children).toContain("\n");
  });

  it("starts the line of the first month below the top edge, at the chip", async () => {
    await renderWithProviders(<HistoryMonthHeader {...PROPS} isFirst />);

    expect(lineStyle().top).toBeGreaterThan(0);
  });

  it("lets the line of a later month reach up over the seam to the previous row", async () => {
    await renderWithProviders(<HistoryMonthHeader {...PROPS} isFirst={false} />);

    expect(lineStyle().top).toBeLessThan(0);
  });

  it("puts the summary right of the chip at a normal font", async () => {
    // The Jest default font scale is 2, so the normal case needs an explicit scale.
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: 1 } });
    await renderWithProviders(<HistoryMonthHeader {...PROPS} isFirst={false} />);

    expect(summaryStyle().marginLeft).toBe("auto");
  });

  it("indents the summary under the chip to the row texts at a large font", async () => {
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_FONT_SCALE } });
    await renderWithProviders(<HistoryMonthHeader {...PROPS} isFirst={false} />);

    // Header padding is subtracted: the summary starts at the same x as the row texts.
    expect(summaryStyle().marginLeft).toBe(ROW_PADDING_LEFT + RAIL_WIDTH - spacing("space-4"));
  });
});
