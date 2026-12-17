import { screen } from "@testing-library/react-native";

import type { StationDetail } from "@/features/stations/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationDetailContent } from "./StationDetailContent";

const STATION: StationDetail = {
  id: "s1",
  name: "Aral Musterstadt",
  brand: "ARAL",
  street: "Hauptstraße",
  houseNumber: "12",
  place: "Dortmund",
  isOpen: true,
  coordinates: { lat: 48.78, lng: 9.18 },
  pricesTenthCents: { e5: null, e10: 1729, diesel: null },
  openingTimes: [],
  overrides: [],
  wholeDay: false,
  fetchedAt: new Date(2026, 10, 30, 9, 52),
};
const ROUTE = { onPress: jest.fn(), failed: false, onDismissFailure: jest.fn() };

function renderContent(station: StationDetail) {
  return renderWithProviders(
    <StationDetailContent station={station} costs={null} onRefuel={jest.fn()} route={ROUTE} />,
  );
}

describe("StationDetailContent", () => {
  it("shows brand and address with a dot but speaks them with a comma", async () => {
    await renderContent(STATION);

    const subtitle = screen.getByText(/ARAL ·/);
    expect(subtitle).toHaveProp("accessibilityLabel", "ARAL, Hauptstraße 12, Dortmund");
  });

  it("speaks only the address if the brand is missing", async () => {
    await renderContent({ ...STATION, brand: null });

    expect(screen.getByLabelText("Hauptstraße 12, Dortmund")).toBeOnTheScreen();
  });

  it("shows no subtitle without brand and address", async () => {
    await renderContent({ ...STATION, brand: null, street: null, houseNumber: null, place: null });

    expect(screen.queryByText(/Dortmund/)).not.toBeOnTheScreen();
  });
});

describe("StationDetailContent route button", () => {
  it("offers the route if the position is known", async () => {
    await renderContent(STATION);

    expect(screen.getByRole("button", { name: /^Route zu Aral Musterstadt/ })).toBeOnTheScreen();
  });

  it("hides only the route button without a position, the rest stays", async () => {
    await renderContent({ ...STATION, coordinates: null });

    expect(screen.queryByText("Route")).not.toBeOnTheScreen();
    expect(screen.getByText("Hier tanken")).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Super E10/)).toBeOnTheScreen();
  });
});

describe("StationDetailContent fuel highlight", () => {
  it("marks the row of the fuel the list was sorted for", async () => {
    await renderWithProviders(
      <StationDetailContent
        station={STATION}
        costs={null}
        highlightFuel="e10"
        onRefuel={jest.fn()}
        route={ROUTE}
      />,
    );

    expect(screen.getAllByText("Deine Sorte")).toHaveLength(1);
    expect(screen.getByLabelText(/^Super E10, Deine Sorte: /)).toBeOnTheScreen();
  });

  it("marks nothing without a fuel", async () => {
    await renderContent(STATION);

    expect(screen.queryByText("Deine Sorte")).not.toBeOnTheScreen();
  });
});

describe("StationDetailContent fuel highlight without a price", () => {
  it("speaks the mark and 'not available' for a highlighted fuel the station does not sell", async () => {
    await renderWithProviders(
      <StationDetailContent
        station={STATION}
        costs={null}
        highlightFuel="e5"
        onRefuel={jest.fn()}
        route={ROUTE}
      />,
    );

    expect(screen.getByLabelText("Super E5, Deine Sorte: nicht verfügbar")).toBeOnTheScreen();
  });
});
