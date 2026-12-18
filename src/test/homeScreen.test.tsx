// The screen lives in src/app, where a test file would count as a route; so the test sits here.
import { screen } from "@testing-library/react-native";

import HomeScreen from "@/app/(tabs)/index";
import { useHistory } from "@/features/refuelings/hooks/useHistory";
import type { useRefuelingNotice as UseRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import type { Vehicle } from "@/features/vehicles/types";
import { renderWithProviders } from "@/test/renderWithProviders";

jest.mock("expo-router", () => ({
  useRouter: () => ({ navigate: jest.fn() }),
}));
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({
  useActiveVehicle: (): Vehicle => ({
    id: "v1",
    name: "Golf",
    fuelType: "e10",
    initialOdometerKm: 50_000,
    tankCapacityMl: 50_000,
    makeModel: null,
    licensePlate: null,
    manufacturerConsumptionMlPer100Km: null,
    createdAt: "2026-01-01",
  }),
}));
jest.mock("@/features/refuelings/hooks/useRefuelingNotice", () => ({
  useRefuelingNotice: (): ReturnType<typeof UseRefuelingNotice> => ({
    message: "",
    isVisible: false,
    dismiss: jest.fn(),
  }),
}));
jest.mock("@/features/stats/hooks/useHomeOverview", () => ({
  useHomeOverview: () => ({
    overview: jest
      .requireActual("@/features/stats/logic/overview")
      .homeOverview([], 0, "2026-12-03"),
    rangeKm: null,
    manufacturerComparison: null,
    isEmpty: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock("@/features/refuelings/hooks/useHistory", () => ({ useHistory: jest.fn() }));

describe("HomeScreen", () => {
  it("shows the overview without the latest refuelings while the history sections are not there", async () => {
    jest.mocked(useHistory).mockReturnValue({
      sections: undefined,
      insights: undefined,
      bargains: undefined,
    } as ReturnType<typeof useHistory>);

    await renderWithProviders(<HomeScreen />);

    expect(screen.getByText("Ø-Verbrauch (12 Monate)")).toBeOnTheScreen();
    expect(screen.queryByText("Zuletzt getankt")).toBeNull();
  });
});
