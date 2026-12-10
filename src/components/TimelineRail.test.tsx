import { screen } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";

import { LARGE_FONT_SCALE } from "@/lib/fontScale";
import { lightTheme } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { TimelineRail } from "./TimelineRail";

// The rail is hidden from screen readers on purpose, so the queries must include hidden elements.
const HIDDEN = { includeHiddenElements: true };

function hasLine(side: "above" | "below"): boolean {
  return screen.queryByTestId(`timeline-line-${side}`, HIDDEN) !== null;
}

const DEFAULT_WINDOW = Dimensions.get("window");

function probeStyle() {
  return StyleSheet.flatten(screen.getByTestId("timeline-probe", HIDDEN).props.style);
}

describe("TimelineRail", () => {
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

  it("runs the line through the row up to the month chip and on to the next row", async () => {
    await renderWithProviders(<TimelineRail isLast={false} />);

    expect(hasLine("above")).toBe(true);
    expect(hasLine("below")).toBe(true);
  });

  it("ends the line of the last row of the list at its dot", async () => {
    await renderWithProviders(<TimelineRail isLast />);

    expect(hasLine("above")).toBe(true);
    expect(hasLine("below")).toBe(false);
    expect(screen.getByTestId("timeline-rail", HIDDEN)).toBeTruthy();
  });

  it("starts the line of the first row without a month chip at its dot", async () => {
    await renderWithProviders(<TimelineRail isFirst isLast={false} />);

    expect(hasLine("above")).toBe(false);
    expect(hasLine("below")).toBe(true);
  });

  it("draws no line at all for a list of a single row", async () => {
    await renderWithProviders(<TimelineRail isFirst isLast />);

    expect(hasLine("above")).toBe(false);
    expect(hasLine("below")).toBe(false);
  });

  it("hides the whole rail, probe included, from screen readers", async () => {
    await renderWithProviders(<TimelineRail isLast={false} />);

    expect(screen.queryByTestId("timeline-rail")).toBeNull();
  });

  it("sizes the dot box with a titleMedium probe just below the large font scale", async () => {
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_FONT_SCALE - 0.1 } });
    await renderWithProviders(<TimelineRail isLast={false} />);

    expect(probeStyle().fontSize).toBe(lightTheme.fonts.titleMedium.fontSize);
  });

  it("sizes the dot box with a labelLarge probe from the large font scale on", async () => {
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_FONT_SCALE } });
    await renderWithProviders(<TimelineRail isLast={false} />);

    expect(probeStyle().fontSize).toBe(lightTheme.fonts.labelLarge.fontSize);
  });
});
