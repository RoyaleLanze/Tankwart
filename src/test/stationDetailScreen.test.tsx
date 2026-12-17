// The screen lives in src/app, where a test file would count as a route; so the test sits here.
// The real useStationDetail runs on a real QueryClient; only the request is replaced.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Text as MockText } from "react-native";

import StationDetailScreen from "@/app/stations/[id]";
import { fetchStationDetail, StationsError } from "@/features/stations/api/stationsApi";
import type { StationDetail } from "@/features/stations/types";

import { renderWithProviders } from "./renderWithProviders";

const mockRouter = {
  navigate: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(),
};
const mockParams = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams(),
  Stack: {
    Screen: ({ options }: { options: { title: string } }) => <MockText>{options.title}</MockText>,
  },
}));
jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/features/auth/api/authApi", () => ({ signOut: jest.fn() }));
jest.mock("@/features/refuelings/hooks/queueRefuelingMutation", () => ({
  useUnsentRefuelingCount: () => 0,
}));
jest.mock("@/features/stations/api/stationsApi", () => ({
  ...jest.requireActual("@/features/stations/api/stationsApi"),
  fetchStationDetail: jest.fn(),
}));
const mockUseStationCosts = jest.fn();
jest.mock("@/features/stations/hooks/useStationCosts", () => ({
  useStationCosts: (...args: unknown[]) => mockUseStationCosts(...args),
}));
jest.mock("@/features/stations/hooks/useStationRoute", () => ({
  useStationRoute: () => ({ open: jest.fn(), failed: false, dismissFailure: jest.fn() }),
}));
jest.mock("@/components/StationDetailContent", () => ({
  StationDetailContent: ({
    station,
    onRefuel,
  }: {
    station: StationDetail;
    onRefuel: () => void;
  }) => <MockText onPress={onRefuel}>{`content of ${station.name}`}</MockText>,
}));
const fetchMock = jest.mocked(fetchStationDetail);

const MINUTE_MS = 60 * 1000;
const STATION: StationDetail = {
  id: "s1",
  name: "Aral",
  brand: null,
  street: null,
  houseNumber: null,
  place: null,
  isOpen: true,
  coordinates: { lat: 48.78, lng: 9.18 },
  pricesTenthCents: { e5: null, e10: 1729, diesel: null },
  openingTimes: [],
  overrides: [],
  wholeDay: false,
  fetchedAt: new Date(2026, 10, 30, 9, 52),
};
const FAILED_REFRESH_TEXT = "Aktualisierung fehlgeschlagen, Preise von 09:52";
const NOT_FOUND_TEXT = "Diese Tankstelle wurde nicht gefunden.";

let queryClient: QueryClient;
function renderScreen() {
  return renderWithProviders(
    <QueryClientProvider client={queryClient}>
      <StationDetailScreen />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams.mockReturnValue({ id: "s1" });
  mockUseStationCosts.mockReturnValue(null);
  mockRouter.canGoBack.mockReset();
  queryClient = new QueryClient();
});

afterEach(() => queryClient.clear());

describe("StationDetailScreen", () => {
  it("shows the loading state while nothing has arrived", async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    await renderScreen();

    expect(screen.getByText("Tankstelle wird geladen …")).toBeOnTheScreen();
  });

  it("shows the station with its name as the title", async () => {
    fetchMock.mockResolvedValue(STATION);
    await renderScreen();

    expect(await screen.findByText("content of Aral")).toBeOnTheScreen();
    expect(screen.getByText("Aral")).toBeOnTheScreen();
    expect(screen.queryByText(FAILED_REFRESH_TEXT)).not.toBeOnTheScreen();
  });

  it("opens the refueling form for this station", async () => {
    fetchMock.mockResolvedValue(STATION);
    await renderScreen();

    fireEvent.press(await screen.findByText("content of Aral"));

    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: "/refuelings/new",
      params: { stationId: "s1" },
    });
  });

  it("passes the distance and fuel from the route to the cost calculation", async () => {
    mockParams.mockReturnValue({ id: "s1", distance: "2500", fuel: "diesel" });
    fetchMock.mockResolvedValue(STATION);
    await renderScreen();

    await screen.findByText("content of Aral");

    expect(mockUseStationCosts).toHaveBeenLastCalledWith(STATION, {
      fuelType: "diesel",
      distanceMeters: 2500,
    });
  });

  it("keeps the old station and warns with the time if a reload failed", async () => {
    // Older than the 5-minute staleTime of useStationDetail, so the mounted screen refetches.
    queryClient.setQueryData(["station-detail", "s1"], STATION, {
      updatedAt: Date.now() - 6 * MINUTE_MS,
    });
    fetchMock.mockRejectedValue(new StationsError("network"));
    await renderScreen();

    expect(await screen.findByText(FAILED_REFRESH_TEXT)).toBeOnTheScreen();
    expect(screen.getByText("content of Aral")).toBeOnTheScreen();
  });

  it("shows the error with a retry button if loading failed, and loads again on retry", async () => {
    fetchMock.mockRejectedValueOnce(new StationsError("network")).mockResolvedValueOnce(STATION);
    await renderScreen();

    const retryButton = await screen.findByRole("button", { name: /Erneut versuchen/ });
    await act(async () => {
      fireEvent.press(retryButton);
    });

    expect(await screen.findByText("content of Aral")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Erneut versuchen/ })).not.toBeOnTheScreen();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("offers signing out next to the old station if a reload failed as unauthorized", async () => {
    queryClient.setQueryData(["station-detail", "s1"], STATION, {
      updatedAt: Date.now() - 6 * MINUTE_MS,
    });
    fetchMock.mockRejectedValue(new StationsError("unauthorized"));
    await renderScreen();

    expect(await screen.findByRole("button", { name: /Abmelden/ })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /Erneut versuchen/ })).toBeOnTheScreen();
    expect(screen.getByText("content of Aral")).toBeOnTheScreen();
  });

  it("offers signing out on the error screen if loading failed as unauthorized", async () => {
    fetchMock.mockRejectedValue(new StationsError("unauthorized"));
    await renderScreen();

    expect(await screen.findByRole("button", { name: /Abmelden/ })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /Erneut versuchen/ })).toBeOnTheScreen();
  });

  it("offers no sign-out if loading failed for another reason", async () => {
    fetchMock.mockRejectedValue(new StationsError("network"));
    await renderScreen();

    await screen.findByRole("button", { name: /Erneut versuchen/ });
    expect(screen.queryByRole("button", { name: /Abmelden/ })).not.toBeOnTheScreen();
  });

  it("says the station was not found, without a retry button", async () => {
    fetchMock.mockRejectedValue(new StationsError("stationNotFound"));
    await renderScreen();

    expect(await screen.findByText(NOT_FOUND_TEXT)).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Erneut versuchen/ })).not.toBeOnTheScreen();
  });

  it("goes back from the not-found screen if there is a screen to go back to", async () => {
    fetchMock.mockRejectedValue(new StationsError("stationNotFound"));
    mockRouter.canGoBack.mockReturnValueOnce(true);
    await renderScreen();

    await screen.findByText(NOT_FOUND_TEXT);
    fireEvent.press(screen.getByRole("button", { name: "Zurück" }));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1));
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("opens the station list from the not-found screen if there is nothing to go back to", async () => {
    fetchMock.mockRejectedValue(new StationsError("stationNotFound"));
    mockRouter.canGoBack.mockReturnValueOnce(false);
    await renderScreen();

    await screen.findByText(NOT_FOUND_TEXT);
    fireEvent.press(screen.getByRole("button", { name: "Zurück" }));

    expect(mockRouter.replace).toHaveBeenCalledWith("/stations");
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
