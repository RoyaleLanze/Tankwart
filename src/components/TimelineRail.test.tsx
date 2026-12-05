import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { TimelineRail } from "./TimelineRail";

// The rail is hidden from screen readers on purpose, so the queries must include hidden elements.
const HIDDEN = { includeHiddenElements: true };

function hasLine(side: "above" | "below"): boolean {
  return screen.queryByTestId(`timeline-line-${side}`, HIDDEN) !== null;
}

describe("TimelineRail", () => {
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

  it("hides the whole rail, probe included, from screen readers", async () => {
    await renderWithProviders(<TimelineRail isLast={false} />);

    expect(screen.queryByTestId("timeline-rail")).toBeNull();
  });
});
