import { geocodeAsync } from "expo-location";

import { GEOCODE_TIMEOUT_MS, geocodePlace } from "./geocode";

// Factory mock: the real module needs the native location module.
jest.mock("expo-location", () => ({ geocodeAsync: jest.fn() }));
const geocode = jest.mocked(geocodeAsync);

describe("geocodePlace", () => {
  beforeEach(() => jest.spyOn(console, "warn").mockImplementation(() => undefined));
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    geocode.mockReset();
  });

  it("finds a place and passes the typed text on", async () => {
    geocode.mockResolvedValue([{ latitude: 51.5, longitude: 7.4 }] as never);

    await expect(geocodePlace("Dortmund")).resolves.toEqual({
      kind: "found",
      position: { lat: 51.5, lng: 7.4 },
      label: "Dortmund",
    });
    expect(geocode).toHaveBeenCalledWith("Dortmund");
  });

  it("reports notFound for no hits", async () => {
    geocode.mockResolvedValue([]);
    await expect(geocodePlace("Xyzzy")).resolves.toEqual({ kind: "notFound" });
  });

  it("reports geocoderUnavailable when the geocoder throws", async () => {
    geocode.mockRejectedValue(new Error("grpc failed"));
    await expect(geocodePlace("Dortmund")).resolves.toEqual({ kind: "geocoderUnavailable" });
  });

  it("reports geocoderUnavailable when the geocoder does not answer in time", async () => {
    jest.useFakeTimers();
    geocode.mockReturnValue(new Promise(() => undefined));

    const result = geocodePlace("Dortmund");
    await jest.advanceTimersByTimeAsync(GEOCODE_TIMEOUT_MS);

    await expect(result).resolves.toEqual({ kind: "geocoderUnavailable" });
  });
});
