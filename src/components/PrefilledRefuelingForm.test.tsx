import { fireEvent, screen } from "@testing-library/react-native";
import { Text as MockText } from "react-native";

import { StationsError } from "@/features/stations/api/stationsApi";
import type { StationDetail } from "@/features/stations/types";
import type { Vehicle } from "@/features/vehicles/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { PrefilledRefuelingForm } from "./PrefilledRefuelingForm";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
const mockUseStationDetail = jest.fn();
jest.mock("@/features/stations/hooks/useStationDetail", () => ({
  useStationDetail: (...args: unknown[]) => mockUseStationDetail(...args),
}));
// The form is tested in NewRefuelingForm.test.tsx; here only what it gets is of interest.
jest.mock("@/components/NewRefuelingForm", () => ({
  NewRefuelingForm: ({ station }: { station?: { name: string } }) => (
    <MockText>{station ? `form for ${station.name}` : "form without station"}</MockText>
  ),
}));

const formProps = { userId: "u1", vehicle: {} as Vehicle, refuelings: [] };
const STATION = { id: "s1", name: "Aral" } as StationDetail;

function renderPrefilled() {
  return renderWithProviders(<PrefilledRefuelingForm stationId="s1" {...formProps} />);
}

describe("PrefilledRefuelingForm", () => {
  it("asks for the station it was opened with and shows the form with it", async () => {
    mockUseStationDetail.mockReturnValue({ data: STATION, error: null, refetch: jest.fn() });
    await renderPrefilled();

    expect(mockUseStationDetail).toHaveBeenCalledWith("s1");
    expect(screen.getByText("form for Aral")).toBeOnTheScreen();
  });

  it("shows the loading state until the station is there", async () => {
    mockUseStationDetail.mockReturnValue({ data: undefined, error: null, refetch: jest.fn() });
    await renderPrefilled();

    expect(screen.getByText("Tankstelle wird geladen …")).toBeOnTheScreen();
    expect(screen.queryByText(/^form /)).not.toBeOnTheScreen();
  });

  it("offers retry and the form without station when loading fails", async () => {
    const refetch = jest.fn();
    mockUseStationDetail.mockReturnValue({
      data: undefined,
      error: new StationsError("upstreamUnavailable"),
      refetch,
    });
    await renderPrefilled();

    expect(screen.getByText(/Tankerkönig ist gerade nicht erreichbar/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(refetch).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("button", { name: "Ohne Tankstelle erfassen" }));
    expect(screen.getByText("form without station")).toBeOnTheScreen();
  });

  it("does not offer retry for an unknown station, only the form without station", async () => {
    mockUseStationDetail.mockReturnValue({
      data: undefined,
      error: new StationsError("stationNotFound"),
      refetch: jest.fn(),
    });
    await renderPrefilled();

    expect(screen.getByText("Diese Tankstelle wurde nicht gefunden.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Erneut versuchen" })).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Ohne Tankstelle erfassen" }));
    expect(screen.getByText("form without station")).toBeOnTheScreen();
  });
});
