import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import type { Station } from "@/features/stations/types";
import { STATION_CARD_STACK_SCALE } from "@/lib/fontScale";
import { lightTheme } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationCard } from "./StationCard";

const NBSP = String.fromCharCode(0xa0);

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

const DEFAULT_WINDOW = Dimensions.get("window");

/** Jest's default font scale is 2, so layout tests set the scale they need. */
function setFontScale(fontScale: number) {
  Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale } });
}

describe("StationCard", () => {
  afterEach(() => act(() => Dimensions.set({ window: DEFAULT_WINDOW })));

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

  it("does not make the price a second accessibility stop inside the card", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    // The card label already speaks the price; a labelled price node would be a second stop.
    expect(screen.queryByLabelText("1 Euro 74,9 Cent pro Liter")).not.toBeOnTheScreen();
    expect(screen.getByRole("button")).toHaveProp(
      "accessibilityLabel",
      expect.stringContaining("1 Euro 74,9 Cent pro Liter"),
    );
  });

  it("puts the badge above the row, so the price lines up with the name", async () => {
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null, detour: "unknown" }}
        onPress={jest.fn()}
      />,
    );

    expect(within(screen.getByTestId("station-card-row")).queryByText("Günstigste")).toBeNull();
    expect(screen.getByText("Günstigste")).toBeOnTheScreen();
  });

  it("hints at what the card opens", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.getByRole("button")).toHaveProp(
      "accessibilityHint",
      "Zeigt Preise, Öffnungszeiten und Route",
    );
  });

  it("starts the spoken label with 'cheapest' for the cheapest station", async () => {
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null, detour: "unknown" }}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /^günstigste Tankstelle, Aral/ })).toBeOnTheScreen();
  });

  it.each([
    [
      "included",
      "Günstigste inkl. Umweg",
      /^Spart 2,00 € inkl\. Umweg ggü\. Shell, 1,2 km$/,
      /^günstigste Tankstelle inklusive Umweg, .*spart 2,00 € inklusive Umweg/,
    ],
    [
      "unknown",
      "Günstigste",
      "Ohne Umweg gerechnet (Verbrauch unbekannt).",
      /^günstigste Tankstelle, .*entfernt, ohne Umweg gerechnet, Verbrauch unbekannt$/,
    ],
    [
      "off",
      "Günstigste",
      "Ohne Umweg gerechnet (Umweg einrechnen ist aus).",
      /^günstigste Tankstelle, .*entfernt, ohne Umweg gerechnet, weil Umweg einrechnen aus ist$/,
    ],
  ] as const)(
    "says in text whether and why the detour is counted (%s)",
    async (detour, badge, shown, spoken) => {
      const reference = { name: "Shell", distanceMeters: 1_200 };
      await renderWithProviders(
        <StationCard
          station={STATION}
          fuelType="e10"
          cheapest={{ savings: { cents: 200, reference }, detour }}
          onPress={jest.fn()}
        />,
      );
      expect(screen.getByText(badge)).toBeOnTheScreen();
      expect(screen.getByText(shown)).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: spoken })).toBeOnTheScreen();
    },
  );

  it("speaks the whole label of the cheapest card in order, savings last", async () => {
    const reference = { name: "Shell", distanceMeters: 1_200 };
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: { cents: 200, reference }, detour: "included" }}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByRole("button")).toHaveProp(
      "accessibilityLabel",
      `günstigste Tankstelle inklusive Umweg, Aral Musterstadt, Hauptstraße 12, Dortmund, 800${NBSP}m, 1 Euro 74,9 Cent pro Liter, Geöffnet, spart 2,00${NBSP}€ inklusive Umweg gegenüber Shell, 1,2${NBSP}km entfernt`,
    );
  });

  it("shows no badge, savings or detour note on a card that is not the cheapest", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.queryByText(/Günstigste/)).not.toBeOnTheScreen();
    expect(screen.queryByText(/Spart/)).not.toBeOnTheScreen();
    expect(screen.queryByText(/Ohne Umweg gerechnet/)).not.toBeOnTheScreen();
    expect(screen.getByRole("button")).not.toHaveProp(
      "accessibilityLabel",
      expect.stringMatching(/günstigste Tankstelle|spart/),
    );
  });

  it("marks the cheapest card with the badge but shows no savings line without savings", async () => {
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null, detour: "included" }}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText("Günstigste inkl. Umweg")).toBeOnTheScreen();
    expect(screen.queryByText(/Spart/)).not.toBeOnTheScreen();
    expect(screen.getByRole("button")).not.toHaveProp(
      "accessibilityLabel",
      expect.stringContaining("spart"),
    );
  });

  it("shows the gap to the cheapest price as text and in the spoken label", async () => {
    await renderWithProviders(
      <StationCard station={STATION} fuelType="e10" priceGap={40} onPress={jest.fn()} />,
    );

    expect(screen.getByText("+4\u00A0ct zum günstigsten geöffneten Preis")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: /Geöffnet, 4 Cent teurer als die günstigste geöffnete Tankstelle$/,
      }),
    ).toBeOnTheScreen();
  });

  it("shows no gap line without a gap", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.queryByText(/zum günstigsten geöffneten Preis/)).not.toBeOnTheScreen();
  });

  it("shows no gap on the highlighted card, even if its litre price is higher", async () => {
    // The winner including the detour can have a higher litre price than another open station.
    await renderWithProviders(
      <StationCard
        station={STATION}
        fuelType="e10"
        cheapest={{ savings: null, detour: "included" }}
        priceGap={40}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText("Günstigste inkl. Umweg")).toBeOnTheScreen();
    expect(screen.queryByText(/zum günstigsten geöffneten Preis/)).not.toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^günstigste Tankstelle inklusive Umweg/ }),
    ).not.toHaveProp("accessibilityLabel", expect.stringContaining("teurer als"));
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
        cheapest={{ savings: null, detour: "unknown" }}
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

  it("clips the ripple at the inner edge of the border with a wrapper around the button", async () => {
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);
    expect(screen.getByTestId("station-card-ripple-clip")).toHaveStyle({
      borderRadius: 14,
      overflow: "hidden",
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

  it("puts the texts beside price and open state at a normal font", async () => {
    setFontScale(1);
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.getByTestId("station-card-row")).toHaveStyle({ flexDirection: "row" });
  });

  it("stacks price and open state under the texts at a large font, label unchanged", async () => {
    setFontScale(STATION_CARD_STACK_SCALE);
    await renderWithProviders(<StationCard station={STATION} fuelType="e10" onPress={jest.fn()} />);

    expect(screen.getByTestId("station-card-row")).toHaveStyle({ flexDirection: "column" });
    expect(screen.getByText("Geöffnet")).toBeOnTheScreen();
    expect(
      screen.getByRole("button", {
        name: /Aral Musterstadt.*Hauptstraße 12, Dortmund.*800.*1 Euro 74,9 Cent pro Liter, Geöffnet/,
      }),
    ).toBeOnTheScreen();
  });
});
