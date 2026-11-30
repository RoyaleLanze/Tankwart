import {
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";

import {
  CURRENT_POSITION_ACCURACY,
  CURRENT_POSITION_TIMEOUT_MS,
  LAST_KNOWN_MAX_AGE_MS,
  LAST_KNOWN_REQUIRED_ACCURACY_M,
  locateDevice,
  readLocationAccess,
} from "./location";

// Factory mock: the real module needs the native location module.
jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  getCurrentPositionAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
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

function deny(canAskAgain: boolean) {
  requestPermission.mockResolvedValue({ granted: false, canAskAgain } as Permission);
}

/** A fresh position that arrives after `ms` (fake timers). */
function fixAfter(ms: number) {
  current.mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(FIX), ms)));
}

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

  it.each([true, false])(
    "reports denied (canAskAgain %s) without reading a position",
    async (canAskAgain) => {
      deny(canAskAgain);

      await expect(locateDevice()).resolves.toEqual({ kind: "denied", canAskAgain });
      expect(lastKnown).not.toHaveBeenCalled();
      expect(current).not.toHaveBeenCalled();
    },
  );

  it("accepts a cached position of at most the maximum age", async () => {
    grant();
    lastKnown.mockResolvedValue(FIX);

    await locateDevice();

    expect(lastKnown).toHaveBeenCalledWith(
      expect.objectContaining({ maxAge: LAST_KNOWN_MAX_AGE_MS }),
    );
  });

  it("takes a fresh position with the configured accuracy when the cache is empty", async () => {
    grant();
    lastKnown.mockResolvedValue(null);
    current.mockResolvedValue(FIX);

    await expect(locateDevice()).resolves.toEqual({
      kind: "located",
      position: POSITION,
      approximate: false,
    });
    expect(current).toHaveBeenCalledWith({ accuracy: CURRENT_POSITION_ACCURACY });
  });

  it("flags the position as approximate for the coarse permission", async () => {
    grant("coarse");
    lastKnown.mockResolvedValue(null);
    current.mockResolvedValue(FIX);

    await expect(locateDevice()).resolves.toMatchObject({ kind: "located", approximate: true });
  });

  describe("timeout of the fresh position", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      grant();
      lastKnown.mockResolvedValue(null);
    });
    afterEach(() => jest.useRealTimers());

    it("reports unavailable when no fix arrives within the timeout", async () => {
      current.mockReturnValue(new Promise(() => {}));

      const result = locateDevice();
      await jest.advanceTimersByTimeAsync(CURRENT_POSITION_TIMEOUT_MS);

      await expect(result).resolves.toEqual({ kind: "unavailable" });
    });

    it("still uses a fix that arrives 1 ms before the timeout", async () => {
      fixAfter(CURRENT_POSITION_TIMEOUT_MS - 1);

      const result = locateDevice();
      await jest.advanceTimersByTimeAsync(CURRENT_POSITION_TIMEOUT_MS);

      await expect(result).resolves.toMatchObject({ kind: "located", position: POSITION });
    });
  });
});

describe("readLocationAccess", () => {
  const readPermission = jest.mocked(getForegroundPermissionsAsync);
  type Stored = Awaited<ReturnType<typeof getForegroundPermissionsAsync>>;

  beforeEach(() => jest.resetAllMocks());

  it("reads the permission without asking the user", async () => {
    readPermission.mockResolvedValue({
      status: "granted",
      android: { accuracy: "fine" },
    } as Stored);

    await readLocationAccess();

    expect(readPermission).toHaveBeenCalledTimes(1);
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it("passes a fine grant on as precise", async () => {
    readPermission.mockResolvedValue({
      status: "granted",
      android: { accuracy: "fine" },
    } as Stored);
    await expect(readLocationAccess()).resolves.toBe("precise");
  });

  it("passes a coarse grant on as approximate", async () => {
    readPermission.mockResolvedValue({
      status: "granted",
      android: { accuracy: "coarse" },
    } as Stored);
    await expect(readLocationAccess()).resolves.toBe("approximate");
  });

  it("treats a grant without android information as precise", async () => {
    readPermission.mockResolvedValue({ status: "granted" } as Stored);
    await expect(readLocationAccess()).resolves.toBe("precise");
  });

  it("passes a denial on, whatever canAskAgain says", async () => {
    readPermission.mockResolvedValue({ status: "denied", canAskAgain: false } as Stored);
    await expect(readLocationAccess()).resolves.toBe("denied");
  });

  it("passes the undetermined state on", async () => {
    readPermission.mockResolvedValue({ status: "undetermined", canAskAgain: true } as Stored);
    await expect(readLocationAccess()).resolves.toBe("undetermined");
  });

  it("throws when reading the permission fails", async () => {
    readPermission.mockRejectedValue(new Error("module broken"));
    await expect(readLocationAccess()).rejects.toThrow("module broken");
  });
});
