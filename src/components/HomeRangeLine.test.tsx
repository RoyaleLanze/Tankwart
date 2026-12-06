import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeRangeLine } from "./HomeRangeLine";

describe("HomeRangeLine", () => {
  it("shows the range as an estimate in one line and speaks it in words", async () => {
    await renderWithProviders(<HomeRangeLine rangeKm={780} />);

    expect(screen.getByText(/Reichweite voller Tank:/)).toBeOnTheScreen();
    expect(screen.getByText("ca. 780 km")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Geschätzte Reichweite mit vollem Tank: circa 780 Kilometer"),
    ).toBeTruthy();
  });

  it("is left out without a range", async () => {
    await renderWithProviders(<HomeRangeLine rangeKm={null} />);

    expect(screen.queryByText(/Reichweite/)).toBeNull();
    expect(screen.queryByLabelText(/Geschätzte Reichweite/)).toBeNull();
  });
});
