import { screen } from "@testing-library/react-native";

import type { StationsView } from "@/features/stations/logic/stationsView";
import type { StationsSelection } from "@/features/stations/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StoredStationsList } from "./StoredStationsList";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));

// Stand-in that shows the `refreshing` the list hands to the pull control.
jest.mock("@/components/ThemedRefreshControl", () => ({
  ThemedRefreshControl: ({ refreshing }: { refreshing: boolean }) =>
    jest
      .requireActual("react")
      .createElement(
        jest.requireActual("react-native").Text,
        { testID: "pull" },
        String(refreshing),
      ),
}));
jest.mock("expo-router", () => ({ useRouter: () => ({ navigate: jest.fn() }) }));

const selection: StationsSelection = {
  fuelType: "e10",
  radiusKm: 5,
  sortOrder: "price",
  detourIncluded: false,
  tankSharePercent: 80,
  detourSetting: "on",
};
const filters = {
  selection,
  onFuelChange: jest.fn(),
  onRadiusChange: jest.fn(),
  onSortChange: jest.fn(),
  onSavingsChange: jest.fn(),
};
type StoredView = Extract<StationsView, { kind: "storedList" }>;
const storedView = (refreshing: boolean): StoredView => ({
  kind: "storedList",
  list: { stations: [], fetchedAt: new Date(0) },
  origin: { placeLabel: null, radiusKm: 5 },
  refreshing,
});

async function renderList(refreshing: boolean) {
  await renderWithProviders(
    <StoredStationsList
      view={storedView(refreshing)}
      filters={filters}
      onRefresh={jest.fn()}
      onRetry={jest.fn()}
    />,
  );
}

describe("StoredStationsList", () => {
  it.each([true, false])(
    "hands refreshing=%s to the pull control and the banner button",
    async (refreshing) => {
      await renderList(refreshing);

      expect(screen.getByTestId("pull")).toHaveTextContent(String(refreshing));
      const retry = screen.getByRole("button", { name: /Erneut versuchen/ });
      if (refreshing) expect(retry).toBeDisabled();
      else expect(retry).toBeEnabled();
    },
  );
});
