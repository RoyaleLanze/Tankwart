import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { type RailPosition, TimelineRail } from "./TimelineRail";

// The rail is hidden from screen readers on purpose, so the queries must include hidden elements.
const HIDDEN = { includeHiddenElements: true };

async function renderRail(position: RailPosition) {
  await renderWithProviders(<TimelineRail position={position} />);
}

describe("TimelineRail", () => {
  it.each<RailPosition>(["first", "middle", "last"])("draws the line for %s", async (position) => {
    await renderRail(position);

    expect(screen.getByTestId("timeline-line", HIDDEN)).toBeTruthy();
  });

  it("draws no dangling line for the only entry of a month, just the dot", async () => {
    await renderRail("only");

    expect(screen.queryByTestId("timeline-line", HIDDEN)).toBeNull();
    expect(screen.getByTestId("timeline-rail", HIDDEN)).toBeTruthy();
  });

  it("caps the line at the dot for the first and the last entry", async () => {
    await renderRail("first");
    const first = screen.getByTestId("timeline-line", HIDDEN).props.style;
    screen.unmount();
    await renderRail("last");
    const last = screen.getByTestId("timeline-line", HIDDEN).props.style;

    expect(JSON.stringify(first)).toContain('"top":24');
    expect(JSON.stringify(last)).toContain('"height":24');
  });
});
