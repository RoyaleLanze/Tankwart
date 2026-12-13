import { screen } from "@testing-library/react-native";

import { formatDayAndTime } from "@/lib/format";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationSpecialHours } from "./StationSpecialHours";

const NOW = new Date(Date.UTC(2026, 11, 13, 12));
const START = new Date(Date.UTC(2026, 11, 24, 11)); // 12:00 Berlin
const END = new Date(Date.UTC(2026, 11, 26, 11));
const CLOSED = "24.12.2026, 12:00:00 - 26.12.2026, 12:00:00: geschlossen";

describe("StationSpecialHours", () => {
  it("shows the heading, the range and the translated closure", async () => {
    await renderWithProviders(<StationSpecialHours overrides={[CLOSED]} now={NOW} />);

    expect(screen.getByText("Sonderöffnungszeiten")).toBeOnTheScreen();
    expect(screen.getByText("Geschlossen")).toBeOnTheScreen();
  });

  it("speaks the range like the regular hours", async () => {
    await renderWithProviders(<StationSpecialHours overrides={[CLOSED]} now={NOW} />);

    const from = formatDayAndTime(START, NOW);
    const to = formatDayAndTime(END, NOW);
    expect(screen.getByLabelText(`von ${from} bis ${to} Uhr: Geschlossen`)).toBeOnTheScreen();
  });

  it("shows other texts unchanged", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["24.12.2026, 12:00:00 - 26.12.2026, 12:00:00: bis 14 Uhr offen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("bis 14 Uhr offen")).toBeOnTheScreen();
  });

  it("renders nothing without current entries", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["01.11.2026, 00:00:00 - 02.11.2026, 00:00:00: vorbei", "kaputt"]}
        now={NOW}
      />,
    );

    expect(screen.queryByText("Sonderöffnungszeiten")).not.toBeOnTheScreen();
  });
});
