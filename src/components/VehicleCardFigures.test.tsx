import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { VehicleCardFigures } from "./VehicleCardFigures";

describe("VehicleCardFigures", () => {
  it("shows the average with the Ø sign and speaks it in words", async () => {
    await renderWithProviders(
      <VehicleCardFigures
        state={{
          status: "ready",
          figures: { odometerKm: 52_400, average: { kind: "value", mlPer100Km: 6_400 } },
        }}
        onRetry={jest.fn()}
      />,
    );

    expect(screen.getByText("Ø-Verbrauch (gesamt)")).toBeOnTheScreen();
    expect(
      screen.getByLabelText(
        "Durchschnittsverbrauch über alle Betankungen: 6,4 Liter pro 100 Kilometer",
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText("Kilometerstand: 52.400 Kilometer")).toBeTruthy();
  });
});
