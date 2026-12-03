import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeRangeTile } from "./HomeRangeTile";

describe("HomeRangeTile", () => {
  it("shows the range as an estimate and speaks it in words", async () => {
    await renderWithProviders(<HomeRangeTile rangeKm={780} noValueHint="Keine Betankung" />);

    expect(screen.getByText("Mit vollem Tank (Schätzung)")).toBeOnTheScreen();
    expect(screen.getByText("ca. 780")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: circa 780 Kilometer"),
    ).toBeTruthy();
  });

  it("says why there is no range", async () => {
    await renderWithProviders(<HomeRangeTile rangeKm={null} noValueHint="Noch zu wenige Daten" />);

    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: Noch zu wenige Daten"),
    ).toBeTruthy();
  });
});
