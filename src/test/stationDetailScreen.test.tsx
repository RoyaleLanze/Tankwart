// The screen lives in src/app, where a test file would count as a route; so the test sits here.
import { fireEvent, screen } from "@testing-library/react-native";
import { Text as MockText } from "react-native";

import StationDetailScreen from "@/app/stations/[id]";
import { useStationDetail } from "@/features/stations/hooks/useStationDetail";
import type { StationDetail } from "@/features/stations/types";

import { renderWithProviders } from "./renderWithProviders";

const mockRouter = {
  navigate: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(),
};
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: "s1" }),
  Stack: {
    Screen: ({ options }: { options: { title: string } }) => <MockText>{options.title}</MockText>,
  },
}));
jest.mock("@/features/stations/hooks/useStationDetail", () => ({ useStationDetail: jest.fn() }));
jest.mock("@/features/stations/hooks/useStationCosts", () => ({ useStationCosts: () => null }));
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
const detailMock = jest.mocked(useStationDetail);
const refetch = jest.fn();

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
  wholeDay: false,
  fetchedAt: new Date(2026, 10, 30, 9, 52),
};

function givenQuery(state: { data?: StationDetail; error?: { code: string } }) {
  detailMock.mockReturnValue({
    data: state.data,
    error: state.error ?? null,
    isError: state.error !== undefined,
    refetch,
  } as ReturnType<typeof useStationDetail>);
}

beforeEach(() => {
  jest.clearAllMocks();
  refetch.mockResolvedValue(undefined);
});

describe("StationDetailScreen", () => {
  it("shows the loading state while nothing has arrived", async () => {
    givenQuery({});
    await renderWithProviders(<StationDetailScreen />);

    expect(screen.getByText("Tankstelle wird geladen …")).toBeOnTheScreen();
  });

  it("shows the station with its name as the title", async () => {
    givenQuery({ data: STATION });
    await renderWithProviders(<StationDetailScreen />);

    expect(screen.getByText("content of Aral")).toBeOnTheScreen();
    expect(screen.getByText("Aral")).toBeOnTheScreen();
    expect(
      screen.queryByText("Aktualisierung fehlgeschlagen, Preise von 09:52"),
    ).not.toBeOnTheScreen();
  });

  it("opens the refueling form for this station", async () => {
    givenQuery({ data: STATION });
    await renderWithProviders(<StationDetailScreen />);

    fireEvent.press(screen.getByText("content of Aral"));

    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: "/refuelings/new",
      params: { stationId: "s1" },
    });
  });

  it("keeps the old station and warns with the time if a reload failed", async () => {
    givenQuery({ data: STATION, error: { code: "network" } });
    await renderWithProviders(<StationDetailScreen />);

    expect(screen.getByText("content of Aral")).toBeOnTheScreen();
    expect(screen.getByText("Aktualisierung fehlgeschlagen, Preise von 09:52")).toBeOnTheScreen();
    fireEvent.press(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("shows the error with a retry button if loading failed", async () => {
    givenQuery({ error: { code: "network" } });
    await renderWithProviders(<StationDetailScreen />);

    expect(screen.queryByText("Diese Tankstelle wurde nicht gefunden.")).not.toBeOnTheScreen();
    fireEvent.press(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("says the station was not found, without a retry button", async () => {
    givenQuery({ error: { code: "stationNotFound" } });
    await renderWithProviders(<StationDetailScreen />);

    expect(screen.getByText("Diese Tankstelle wurde nicht gefunden.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Erneut versuchen/ })).not.toBeOnTheScreen();
  });

  it("goes back from the not-found screen if there is a screen to go back to", async () => {
    givenQuery({ error: { code: "stationNotFound" } });
    mockRouter.canGoBack.mockReturnValue(true);
    await renderWithProviders(<StationDetailScreen />);

    fireEvent.press(screen.getByRole("button", { name: "Zurück" }));

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("opens the station list from the not-found screen if there is nothing to go back to", async () => {
    givenQuery({ error: { code: "stationNotFound" } });
    mockRouter.canGoBack.mockReturnValue(false);
    await renderWithProviders(<StationDetailScreen />);

    fireEvent.press(screen.getByRole("button", { name: "Zurück" }));

    expect(mockRouter.replace).toHaveBeenCalledWith("/stations");
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
