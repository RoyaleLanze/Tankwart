import { screen } from "@testing-library/react-native";

import { formatDayAndTime } from "@/lib/format";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationSpecialHours } from "./StationSpecialHours";

// Device-local times (Jest runs in Europe/Berlin), month is 0-based.
const NOW = new Date(2026, 11, 13, 12);
const START = new Date(2026, 11, 24, 12);
const END = new Date(2026, 11, 26, 12);
const CLOSED = "24.12.2026, 12:00:00 - 26.12.2026, 12:00:00: geschlossen";

describe("StationSpecialHours", () => {
  it("shows the heading, the range and the translated closure", async () => {
    await renderWithProviders(<StationSpecialHours overrides={[CLOSED]} now={NOW} />);

    expect(screen.getByText("Sonderöffnungszeiten")).toBeOnTheScreen();
    expect(screen.getByText("Geschlossen")).toBeOnTheScreen();
    expect(
      screen.getByText(`${formatDayAndTime(START, NOW)} – ${formatDayAndTime(END, NOW)}`),
    ).toBeOnTheScreen();
  });

  it("marks only the running entry with 'Jetzt', also in the spoken text", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={[
          "12.12.2026, 12:00:00 - 14.12.2026, 12:00:00: geschlossen",
          "24.12.2026, 12:00:00 - 26.12.2026, 12:00:00: Kasse",
        ]}
        now={NOW}
      />,
    );

    expect(screen.getAllByText("Jetzt")).toHaveLength(1);
    expect(screen.getByLabelText(/Uhr, Jetzt: Geschlossen$/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/Uhr: Kasse$/)).toBeOnTheScreen();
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
