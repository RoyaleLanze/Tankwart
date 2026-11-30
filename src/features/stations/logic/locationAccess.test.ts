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

  it("is denied for a denied permission with fine or no accuracy", () => {
    expect(toLocationAccess({ state: "denied", androidAccuracy: "fine" })).toBe("denied");
    expect(toLocationAccess({ state: "denied", androidAccuracy: "none" })).toBe("denied");
  });

  it("lets undetermined win over every accuracy", () => {
    expect(toLocationAccess({ state: "undetermined", androidAccuracy: undefined })).toBe(
      "undetermined",
    );
    expect(toLocationAccess({ state: "undetermined", androidAccuracy: "fine" })).toBe(
      "undetermined",
    );
    expect(toLocationAccess({ state: "undetermined", androidAccuracy: "coarse" })).toBe(
      "undetermined",
    );
  });

  it("does not take canAskAgain as input: a permanent denial looks like a denial", () => {
    const snapshot = { state: "denied" as const, androidAccuracy: undefined };
    expect(toLocationAccess({ ...snapshot, canAskAgain: false } as typeof snapshot)).toBe(
      toLocationAccess({ ...snapshot, canAskAgain: true } as typeof snapshot),
    );
  });
});
