import { toLocationResult, type LocationPermission } from "./locationResult";

const FIX = { latitude: 49.0069, longitude: 8.4037 };
const POSITION = { lat: 49.0069, lng: 8.4037 };

function permission(overrides: Partial<LocationPermission> = {}): LocationPermission {
  return { granted: true, canAskAgain: true, androidAccuracy: "fine", ...overrides };
}

describe("toLocationResult", () => {
  it("returns the position as precise for fine accuracy", () => {
    expect(toLocationResult(permission(), FIX)).toEqual({
      kind: "located",
      position: POSITION,
      approximate: false,
    });
  });

  it("flags the position as approximate for coarse accuracy", () => {
    expect(toLocationResult(permission({ androidAccuracy: "coarse" }), FIX)).toEqual({
      kind: "located",
      position: POSITION,
      approximate: true,
    });
  });

  it("treats a missing accuracy as precise", () => {
    expect(toLocationResult(permission({ androidAccuracy: undefined }), FIX)).toMatchObject({
      approximate: false,
    });
  });

  it("returns denied with canAskAgain when the user can still be asked", () => {
    const denied = permission({ granted: false, androidAccuracy: "none" });
    expect(toLocationResult(denied, null)).toEqual({ kind: "denied", canAskAgain: true });
  });

  it("returns denied without canAskAgain after 'don't ask again'", () => {
    const denied = permission({ granted: false, canAskAgain: false });
    expect(toLocationResult(denied, null)).toEqual({ kind: "denied", canAskAgain: false });
  });

  it("prefers denied over a fix", () => {
    expect(toLocationResult(permission({ granted: false }), FIX).kind).toBe("denied");
  });

  it("returns unavailable when granted but there is no fix", () => {
    expect(toLocationResult(permission(), null)).toEqual({ kind: "unavailable" });
  });

  it("treats the accuracy 'none' of a granted permission as precise", () => {
    expect(toLocationResult(permission({ androidAccuracy: "none" }), FIX)).toMatchObject({
      kind: "located",
      approximate: false,
    });
  });

  it.each([
    ["denied", permission({ granted: false }), null],
    ["denied despite a fix", permission({ granted: false }), FIX],
    ["unavailable", permission(), null],
  ])("has no position in the %s result", (_name, perm, fix) => {
    expect(toLocationResult(perm, fix)).not.toHaveProperty("position");
  });

  it("keeps a position at 0/0 (falsy coordinates are valid)", () => {
    expect(toLocationResult(permission(), { latitude: 0, longitude: 0 })).toMatchObject({
      kind: "located",
      position: { lat: 0, lng: 0 },
    });
  });
});
