import type { ComponentProps } from "react";
import { screen, userEvent } from "@testing-library/react-native";

import type { StationsErrorCode } from "@/features/stations/logic/pricesErrors";
import { renderWithProviders } from "@/test/renderWithProviders";

import { EmptyStations } from "./EmptyStations";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/features/auth/api/authApi", () => ({ signOut: jest.fn() }));
jest.mock("@/features/refuelings/hooks/queueRefuelingMutation", () => ({
  useUnsentRefuelingCount: () => 0,
}));

const VIEW = {
  kind: "empty" as const,
  fetchedAt: new Date(2026, 11, 3, 9),
  refreshing: false,
  refreshFailed: false,
  failureCode: undefined as StationsErrorCode | undefined,
};

function renderEmpty(
  overrides: Partial<typeof VIEW> = {},
  onRefresh = jest.fn(),
  placeProps: Partial<ComponentProps<typeof EmptyStations>> = {},
) {
  return renderWithProviders(
    <EmptyStations
      view={{ ...VIEW, ...overrides }}
      radiusKm={5}
      approximate={false}
      {...placeProps}
      onRadiusChange={jest.fn()}
      onRetry={jest.fn()}
      onRefresh={onRefresh}
    />,
  );
}

/** The host ScrollView around the message: the one the finger pulls down. */
function scrollArea() {
  let node = screen.getByText(/keine Tankstellen/).parent;
  while (node && node.type !== "RCTScrollView") node = node.parent;
  if (!node) throw new Error("no ScrollView around the empty message");
  return node;
}

describe("EmptyStations", () => {
  it("starts a refresh when the empty screen is pulled down", async () => {
    const onRefresh = jest.fn();
    await renderEmpty({}, onRefresh);

    await userEvent.setup().pullToRefresh(scrollArea());

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("shows the pull spinner while a refresh runs", async () => {
    await renderEmpty({ refreshing: true });

    expect(scrollArea().props.refreshControl.props.refreshing).toBe(true);
  });

  it("names the time of the old state in the banner of a failed refresh", async () => {
    await renderEmpty({ refreshFailed: true });

    expect(
      screen.getByText("Aktualisierung fehlgeschlagen. Stand 09:00: keine Treffer."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /Abmelden/ })).not.toBeOnTheScreen();
  });

  it("offers signing out in the banner if the refresh failed as unauthorized", async () => {
    await renderEmpty({ refreshFailed: true, failureCode: "unauthorized" });

    expect(screen.getByRole("button", { name: /Abmelden/ })).toBeOnTheScreen();
  });

  describe("without relocating (searched place)", () => {
    it("offers a reload button that refreshes, next to widening the radius", async () => {
      const onRefresh = jest.fn();
      await renderEmpty({}, onRefresh);

      expect(screen.getByText("Umkreis vergrößern")).toBeTruthy();
      await userEvent.setup().press(screen.getByText("Erneut laden"));

      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it("makes the reload button the main action at the biggest radius", async () => {
      await renderEmpty({}, jest.fn(), { radiusKm: 25 });

      expect(screen.queryByText("Umkreis vergrößern")).toBeNull();
      expect(screen.getByText("Erneut laden")).toBeTruthy();
    });
  });

  it("offers relocating instead of reloading around the device position", async () => {
    await renderEmpty({}, jest.fn(), { onRelocate: jest.fn() });

    expect(screen.getByText("Standort neu bestimmen")).toBeTruthy();
    expect(screen.queryByText("Erneut laden")).toBeNull();
  });
});
