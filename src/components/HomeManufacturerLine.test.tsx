import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeManufacturerLine } from "./HomeManufacturerLine";

describe("HomeManufacturerLine", () => {
  it("shows the amount with the words above in one line and speaks it in full", async () => {
    await renderWithProviders(
      <HomeManufacturerLine comparison={{ kind: "above", differenceMl: 600 }} />,
    );

    expect(
      screen.getByText(/^Ø-Verbrauch 0,6.L\/.100.km über Herstellerangabe$/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "Durchschnittsverbrauch 0,6 Liter pro 100 Kilometer über Herstellerangabe",
      ),
    ).toBeTruthy();
  });

  it("shows the words below", async () => {
    await renderWithProviders(
      <HomeManufacturerLine comparison={{ kind: "below", differenceMl: 400 }} />,
    );

    expect(
      screen.getByText(/^Ø-Verbrauch 0,4.L\/.100.km unter Herstellerangabe$/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "Durchschnittsverbrauch 0,4 Liter pro 100 Kilometer unter Herstellerangabe",
      ),
    ).toBeTruthy();
  });

  it("shows only the short sentence when the average matches", async () => {
    await renderWithProviders(
      <HomeManufacturerLine comparison={{ kind: "equal", differenceMl: 50 }} />,
    );

    expect(screen.getByText("Ø-Verbrauch entspricht der Herstellerangabe")).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Durchschnittsverbrauch entspricht der Herstellerangabe"),
    ).toBeTruthy();
  });

  it("is left out without a comparison", async () => {
    await renderWithProviders(<HomeManufacturerLine comparison={null} />);

    expect(screen.queryByText(/Herstellerangabe/)).toBeNull();
  });
});
