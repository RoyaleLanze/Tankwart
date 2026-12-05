import { fireEvent, screen } from "@testing-library/react-native";

import type { Station } from "@/features/stations/types";
import { lightTheme } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationCard } from "./StationCard";

const STATION: Station = {
  id: "s1",
  name: "Aral Musterstadt",
  brand: "ARAL",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  isOpen: true,
  distanceMeters: 800,
  pricesTenthCents: { e5: 1799, e10: 1749, diesel: null },
};

describe("StationCard", () => {
  it("is one button that speaks name, place, price and open state", async () => {
    const onPress = jest.fn();
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={onPress} />);

    const card = screen.getByRole("button", {
      name: /Aral Musterstadt.*Hauptstraße 12, Dortmund.*800.*1 Euro 74,9 Cent pro Liter, Geöffnet/,
    });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("starts the spoken label with 'cheapest' for the cheapest station", async () => {
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null }}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /^günstigste Tankstelle, Aral/ })).toBeOnTheScreen();
  });

  it("shows address, distance and the open state", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.getByText(/Hauptstraße 12, Dortmund · 800/)).toBeOnTheScreen();
    expect(screen.getByText("Geöffnet")).toBeOnTheScreen();
  });

  it("colors only the border of the cheapest card, besides the badge", async () => {
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null }}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByText("Günstigste")).toBeOnTheScreen();
    expect(screen.getByTestId("station-card-container")).toHaveStyle({
      borderWidth: 2,
      borderColor: lightTheme.colors.primary,
    });
  });

  it("gives other cards the same width but a transparent border", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);
    expect(screen.getByTestId("station-card-container")).toHaveStyle({
      borderWidth: 2,
      borderColor: "transparent",
    });
  });

  it("says that the fuel has no price", async () => {
    await renderWithProviders(
      <StationCard station={STATION} fuelType="diesel" onPress={jest.fn()} />,
    );
    expect(
      screen.getByRole("button", { name: /kein Preis für diesen Kraftstoff/ }),
    ).toBeOnTheScreen();
  });
});
