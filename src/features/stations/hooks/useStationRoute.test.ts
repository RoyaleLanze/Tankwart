import { act, renderHook } from "@testing-library/react-native";
import { Linking } from "react-native";

import type { StationDetail } from "../types";
import { useStationRoute } from "./useStationRoute";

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
  fetchedAt: new Date(0),
};

const openUrl = jest.spyOn(Linking, "openURL");

describe("useStationRoute", () => {
  beforeEach(() => openUrl.mockReset());

  it("opens the geo link of the station and does not fail", async () => {
    openUrl.mockResolvedValue(undefined);
    const hook = await renderHook(() => useStationRoute(STATION));

    await act(async () => hook.result.current.open());

    expect(openUrl).toHaveBeenCalledWith("geo:0,0?q=48.78,9.18(Aral)");
    expect(hook.result.current.failed).toBe(false);
  });

  it("fails if no app can open the link, and resets on dismiss", async () => {
    openUrl.mockRejectedValue(new Error("no handler"));
    const hook = await renderHook(() => useStationRoute(STATION));

    await act(async () => hook.result.current.open());
    expect(hook.result.current.failed).toBe(true);

    await act(async () => hook.result.current.dismissFailure());
    expect(hook.result.current.failed).toBe(false);
  });

  it("resets the failure when the user tries again", async () => {
    openUrl.mockRejectedValueOnce(new Error("no handler")).mockResolvedValueOnce(undefined);
    const hook = await renderHook(() => useStationRoute(STATION));

    await act(async () => hook.result.current.open());
    expect(hook.result.current.failed).toBe(true);

    await act(async () => hook.result.current.open());
    expect(hook.result.current.failed).toBe(false);
  });

  it("fails instead of throwing if the link cannot be built", async () => {
    // A lone surrogate makes encodeURIComponent throw a URIError.
    const broken = { ...STATION, name: "Aral \uD800" };
    const hook = await renderHook(() => useStationRoute(broken));

    await act(async () => hook.result.current.open());

    expect(openUrl).not.toHaveBeenCalled();
    expect(hook.result.current.failed).toBe(true);
  });

  it("does nothing without a position of the station", async () => {
    const hook = await renderHook(() => useStationRoute({ ...STATION, coordinates: null }));

    await act(async () => hook.result.current.open());

    expect(openUrl).not.toHaveBeenCalled();
    expect(hook.result.current.failed).toBe(false);
  });

  it("does nothing without a station", async () => {
    const hook = await renderHook(() => useStationRoute(undefined));

    await act(async () => hook.result.current.open());

    expect(openUrl).not.toHaveBeenCalled();
    expect(hook.result.current.failed).toBe(false);
  });
});
