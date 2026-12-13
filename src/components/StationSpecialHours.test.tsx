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

  it("names the date once for a range within one day", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["24.12.2026, 06:00:00 - 24.12.2026, 14:00:00: geschlossen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("24. Dez., 06:00 – 14:00")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("24. Dez., von 06:00 bis 14:00 Uhr: Geschlossen"),
    ).toBeOnTheScreen();
  });

  it("says 'ganztägig' for a whole day, spoken without 'Uhr'", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["24.12.2026, 00:00:00 - 24.12.2026, 23:59:59: geschlossen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("24. Dez., ganztägig")).toBeOnTheScreen();
    expect(screen.getByLabelText("24. Dez., ganztägig: Geschlossen")).toBeOnTheScreen();
  });

  it("shows only the dates for whole days over several days", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["24.12.2026, 00:00:00 - 26.12.2026, 23:59:00: geschlossen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("24. Dez. – 26. Dez.")).toBeOnTheScreen();
    expect(screen.getByLabelText("vom 24. Dez. bis 26. Dez.: Geschlossen")).toBeOnTheScreen();
  });

  it("names the year of a date outside the current year, as formatDayWithYearIfOld does", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["31.12.2026, 00:00:00 - 02.01.2027, 23:59:59: geschlossen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("31. Dez. – 2. Januar 2027")).toBeOnTheScreen();
  });

  it("marks a running all-day entry with 'Jetzt'", async () => {
    await renderWithProviders(
      <StationSpecialHours
        overrides={["13.12.2026, 00:00:00 - 13.12.2026, 23:59:59: geschlossen"]}
        now={NOW}
      />,
    );

    expect(screen.getByText("13. Dez., ganztägig")).toBeOnTheScreen();
    expect(screen.getByText("Jetzt")).toBeOnTheScreen();
    expect(screen.getByLabelText("13. Dez., ganztägig, Jetzt: Geschlossen")).toBeOnTheScreen();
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
