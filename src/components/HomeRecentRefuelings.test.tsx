import type { ComponentProps } from "react";
import { fireEvent, screen } from "@testing-library/react-native";

import {
  HOME_RECENT_COUNT,
  historySections,
  latestEntries,
} from "@/features/refuelings/logic/history";
import type { Refueling } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeRecentRefuelings } from "./HomeRecentRefuelings";

// The rail is hidden from screen readers on purpose, so the queries must include hidden elements.
const HIDDEN = { includeHiddenElements: true };

function refueling(id: string, refueledOn: string, odometerKm: number, stationName: string) {
  const entry: Refueling = {
    id,
    vehicleId: "v1",
    createdAt: `${refueledOn}T10:00:00Z`,
    receiptPath: null,
    refueledOn,
    volumeMl: 40_000,
    pricePerLiterTenthCents: 1750,
    totalCents: 7000,
    odometerKm,
    stationName,
    stationId: null,
    stationAddress: null,
    isFullTank: true,
    previousMissed: false,
    note: null,
  };
  return entry;
}

const ENTRIES = latestEntries(
  historySections(
    [
      refueling("a", "2026-11-03", 10_000, "Aral"),
      refueling("b", "2026-11-20", 10_500, "Shell"),
      refueling("c", "2026-12-02", 11_000, "Esso"),
    ],
    9_000,
  ),
  HOME_RECENT_COUNT,
);

async function renderRecent(
  onOpenRefueling = jest.fn(),
  onOpenHistory = jest.fn(),
  entries = ENTRIES,
  extras: Pick<ComponentProps<typeof HomeRecentRefuelings>, "insights" | "bargains"> = {
    insights: undefined,
    bargains: undefined,
  },
) {
  await renderWithProviders(
    <HomeRecentRefuelings
      entries={entries}
      insights={extras.insights}
      bargains={extras.bargains}
      onOpenRefueling={onOpenRefueling}
      onOpenHistory={onOpenHistory}
    />,
  );
}

describe("HomeRecentRefuelings", () => {
  it("shows the heading and the newest two refuelings, newest first", async () => {
    await renderRecent();

    expect(screen.getByRole("header", { name: "Zuletzt getankt" })).toBeOnTheScreen();
    expect(screen.getByText("Esso")).toBeOnTheScreen();
    expect(screen.getByText("Shell")).toBeOnTheScreen();
    expect(screen.queryByText("Aral")).toBeNull();

    const rows = screen.getAllByRole("button", { name: /Esso|Shell/ });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveAccessibleName(/Esso/);
    expect(rows[1]).toHaveAccessibleName(/Shell/);
  });

  it("connects the rail between the rows: the line starts at the first dot and ends at the last", async () => {
    await renderRecent();

    // Only the second row has a line above its dot; only the first one has a line below it.
    expect(screen.getAllByTestId("timeline-line-above", HIDDEN)).toHaveLength(1);
    expect(screen.getAllByTestId("timeline-line-below", HIDDEN)).toHaveLength(1);
  });

  it("draws no line at all for a single refueling", async () => {
    await renderRecent(jest.fn(), jest.fn(), ENTRIES.slice(0, 1));

    expect(screen.getByText("Esso")).toBeOnTheScreen();
    expect(screen.queryByTestId("timeline-line-above", HIDDEN)).toBeNull();
    expect(screen.queryByTestId("timeline-line-below", HIDDEN)).toBeNull();
  });

  it("opens the history with the text button", async () => {
    const onOpenHistory = jest.fn();
    await renderRecent(jest.fn(), onOpenHistory);

    fireEvent.press(screen.getByRole("button", { name: "Gesamten Verlauf anzeigen" }));
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
  });

  it("marks the row of a bargain and the trend of an insight, by refueling id", async () => {
    // "c" (Esso) is the newest row, "b" (Shell) the second one.
    await renderRecent(jest.fn(), jest.fn(), ENTRIES, {
      insights: new Map([
        ["b", { trend: "worse", isBest: false, averageMlPer100Km: 6000 }],
      ]),
      bargains: new Set(["c"]),
    });

    const [esso, shell] = screen.getAllByRole("button", { name: /Esso|Shell/ });
    expect(esso.props.accessibilityLabel).toMatch(/Esso, Schnäppchen/);
    expect(esso.props.accessibilityLabel).not.toMatch(/als im Schnitt/);
    expect(shell.props.accessibilityLabel).not.toMatch(/Schnäppchen/);
    expect(shell.props.accessibilityLabel).toMatch(/schlechter als im Schnitt/);
  });

  it("opens the refueling that is pressed", async () => {
    const onOpenRefueling = jest.fn();
    await renderRecent(onOpenRefueling);

    fireEvent.press(screen.getByRole("button", { name: /Shell/ }));
    expect(onOpenRefueling).toHaveBeenCalledWith("b");
  });
});
