import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeRangeTile } from "./HomeRangeTile";

describe("HomeRangeTile", () => {
  it("shows the range as an estimate and speaks it in words", async () => {
    await renderWithProviders(<HomeRangeTile rangeKm={780} />);

    expect(screen.getByText("Reichweite voller Tank (Ø 12 Monate)")).toBeOnTheScreen();
    expect(screen.getByText("ca. 780")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: circa 780 Kilometer"),
    ).toBeTruthy();
  });

  it("says why there is no range", async () => {
    await renderWithProviders(<HomeRangeTile rangeKm={null} />);

    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: Noch zu wenige Daten"),
    ).toBeTruthy();
  });
});
