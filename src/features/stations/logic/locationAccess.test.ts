import { toLocationAccess } from "./locationAccess";

describe("toLocationAccess", () => {
  it("is precise for a granted permission with fine accuracy", () => {
    expect(toLocationAccess({ state: "granted", androidAccuracy: "fine" })).toBe("precise");
  });

  it("is approximate only for an explicit coarse accuracy", () => {
    expect(toLocationAccess({ state: "granted", androidAccuracy: "coarse" })).toBe("approximate");
  });

  it("treats a granted permission without accuracy information as precise", () => {
    expect(toLocationAccess({ state: "granted", androidAccuracy: undefined })).toBe("precise");
    expect(toLocationAccess({ state: "granted", androidAccuracy: "none" })).toBe("precise");
  });

  it("is denied for a denied permission, whatever the accuracy", () => {
    expect(toLocationAccess({ state: "denied", androidAccuracy: "coarse" })).toBe("denied");
    expect(toLocationAccess({ state: "denied", androidAccuracy: undefined })).toBe("denied");
  });

  it("is undetermined when the app has not asked yet", () => {
    expect(toLocationAccess({ state: "undetermined", androidAccuracy: "none" })).toBe(
      "undetermined",
    );
  });
});
