import {
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";

import { LAST_KNOWN_REQUIRED_ACCURACY_M, locateDevice } from "./location";

// Factory mock: the real module needs the native location module.
jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
}));
const requestPermission = jest.mocked(requestForegroundPermissionsAsync);
const lastKnown = jest.mocked(getLastKnownPositionAsync);
const current = jest.mocked(getCurrentPositionAsync);

type Position = Awaited<ReturnType<typeof getCurrentPositionAsync>>;
type Permission = Awaited<ReturnType<typeof requestForegroundPermissionsAsync>>;

const FIX = { coords: { latitude: 49.0069, longitude: 8.4037 } } as Position;
const POSITION = { lat: 49.0069, lng: 8.4037 };

function grant(accuracy: "fine" | "coarse" = "fine") {
  requestPermission.mockResolvedValue({
    granted: true,
    canAskAgain: true,
    android: { accuracy },
  } as Permission);
}

describe("locateDevice", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("falls through to a fresh position when reading the cache fails", async () => {
    grant();
    lastKnown.mockRejectedValue(new Error("cache broken"));
    current.mockResolvedValue(FIX);

    await expect(locateDevice()).resolves.toEqual({
      kind: "located",
      position: POSITION,
      approximate: false,
    });
  });

  it("uses the cached position without asking for a fresh one", async () => {
    grant();
    lastKnown.mockResolvedValue(FIX);

    await expect(locateDevice()).resolves.toMatchObject({ kind: "located", position: POSITION });
    expect(current).not.toHaveBeenCalled();
  });

  it("asks the cache only for precise positions", async () => {
    grant("coarse");
    lastKnown.mockResolvedValue(null);
    current.mockResolvedValue(FIX);

    await locateDevice();

    expect(lastKnown).toHaveBeenCalledWith(
      expect.objectContaining({ requiredAccuracy: LAST_KNOWN_REQUIRED_ACCURACY_M }),
    );
  });

  it("reports a failing permission request as permissionError, not as unavailable", async () => {
    requestPermission.mockRejectedValue(new Error("no activity"));

    await expect(locateDevice()).resolves.toEqual({ kind: "permissionError" });
    expect(lastKnown).not.toHaveBeenCalled();
  });

  it("reports unavailable when neither cache nor fresh position works", async () => {
    grant();
    lastKnown.mockResolvedValue(null);
    current.mockRejectedValue(new Error("services off"));

    await expect(locateDevice()).resolves.toEqual({ kind: "unavailable" });
  });
});
