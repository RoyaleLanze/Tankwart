import { screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { RAIL_DOT_CENTER, type RailPosition, railPosition, TimelineRail } from "./TimelineRail";

// The rail is hidden from screen readers on purpose, so the queries must include hidden elements.
const HIDDEN = { includeHiddenElements: true };

function lineStyle() {
  return StyleSheet.flatten(screen.getByTestId("timeline-line", HIDDEN).props.style);
}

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

  it("starts the first line at the dot", async () => {
    await renderRail("first");

    expect(lineStyle()).toMatchObject({ top: RAIL_DOT_CENTER, bottom: 0 });
  });

  it("ends the last line at the dot", async () => {
    await renderRail("last");

    expect(lineStyle()).toMatchObject({ top: 0, height: RAIL_DOT_CENTER });
    expect(lineStyle().bottom).toBeUndefined();
  });

  it("runs the middle line through the full row height", async () => {
    await renderRail("middle");

    expect(lineStyle()).toMatchObject({ top: 0, bottom: 0 });
  });
});

describe("railPosition", () => {
  it("marks a lone entry as only", () => {
    expect(railPosition(0, 1)).toBe("only");
  });

  it("marks two entries as first and last", () => {
    expect([railPosition(0, 2), railPosition(1, 2)]).toEqual(["first", "last"]);
  });

  it("marks the entries between first and last as middle", () => {
    const positions = [0, 1, 2, 3, 4].map((index) => railPosition(index, 5));
    expect(positions).toEqual(["first", "middle", "middle", "middle", "last"]);
  });
});
