import { fireEvent, screen } from "@testing-library/react-native";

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

  it("shows only a loading line, without values or retry, while the refuelings load", async () => {
    await renderWithProviders(
      <VehicleCardFigures state={{ status: "loading" }} onRetry={jest.fn()} />,
    );

    expect(screen.getByText("Kennzahlen werden geladen …")).toBeOnTheScreen();
    expect(screen.queryByText("Erneut versuchen")).toBeNull();
    expect(screen.queryByLabelText(/Kilometerstand/)).toBeNull();
  });

  it("shows the error line with a retry button that calls onRetry once", async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<VehicleCardFigures state={{ status: "error" }} onRetry={onRetry} />);

    expect(screen.getByText("Kennzahlen konnten nicht geladen werden.")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Erneut versuchen"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the odometer and a hint instead of a value when there is no average", async () => {
    await renderWithProviders(
      <VehicleCardFigures
        state={{
          status: "ready",
          figures: { odometerKm: 10_000, average: { kind: "tooFewFullRefuelings" } },
        }}
        onRetry={jest.fn()}
      />,
    );

    expect(screen.getByLabelText("Kilometerstand: 10.000 Kilometer")).toBeTruthy();
    expect(screen.getByText("Zu wenige Vollbetankungen")).toBeOnTheScreen();
    expect(screen.queryByText(/L\/100 km/)).toBeNull();
  });
});
