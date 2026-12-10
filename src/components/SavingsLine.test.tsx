import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { SavingsLine } from "./SavingsLine";

const SAVINGS = { cents: 150, reference: { name: "Shell Altstadt", distanceMeters: 2_400 } };

describe("SavingsLine", () => {
  it("shows amount, reference name and distance, and no note, if the detour is counted", async () => {
    await renderWithProviders(<SavingsLine savings={SAVINGS} detour="included" />);

    expect(
      screen.getByText("Spart 1,50 € inkl. Umweg ggü. Shell Altstadt, 2,4 km"),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Ohne Umweg gerechnet/)).not.toBeOnTheScreen();
  });

  it("drops 'inkl. Umweg' and says why the detour is missing if the consumption is unknown", async () => {
    await renderWithProviders(<SavingsLine savings={SAVINGS} detour="unknown" />);

    expect(screen.getByText("Spart 1,50 € ggü. Shell Altstadt, 2,4 km")).toBeOnTheScreen();
    expect(screen.getByText("Ohne Umweg gerechnet (Verbrauch unbekannt).")).toBeOnTheScreen();
  });

  it("says that the detour is switched off", async () => {
    await renderWithProviders(<SavingsLine savings={SAVINGS} detour="off" />);

    expect(screen.getByText("Spart 1,50 € ggü. Shell Altstadt, 2,4 km")).toBeOnTheScreen();
    expect(screen.getByText("Ohne Umweg gerechnet (Umweg einrechnen ist aus).")).toBeOnTheScreen();
  });

  it("shows a distance below one kilometre in metres", async () => {
    const near = { cents: 5, reference: { name: "Aral", distanceMeters: 800 } };
    await renderWithProviders(<SavingsLine savings={near} detour="included" />);

    expect(screen.getByText("Spart 0,05 € inkl. Umweg ggü. Aral, 800 m")).toBeOnTheScreen();
  });
});
