import { normalizePlaceQuery, toPlaceResult, toSearchOrigin } from "./searchOrigin";

const POSITION = { lat: 51.5136, lng: 7.4653 };

describe("normalizePlaceQuery", () => {
  it("trims the text", () => {
    expect(normalizePlaceQuery("  Dortmund ")).toBe("Dortmund");
  });

  it.each(["", "   ", "\n\t"])("returns null for an empty input %j", (input) => {
    expect(normalizePlaceQuery(input)).toBeNull();
  });
});

describe("toPlaceResult", () => {
  it("takes the first hit and keeps the typed text as label", () => {
    const hits = [
      { latitude: 51.5136, longitude: 7.4653 },
      { latitude: 1, longitude: 2 },
    ];
    expect(toPlaceResult("Dortmund", hits)).toEqual({
      kind: "found",
      position: POSITION,
      label: "Dortmund",
    });
  });

  it("is notFound for an empty answer", () => {
    expect(toPlaceResult("Xyzzy", [])).toEqual({ kind: "notFound" });
  });

  it("is geocoderUnavailable without an answer", () => {
    expect(toPlaceResult("Dortmund", null)).toEqual({ kind: "geocoderUnavailable" });
  });
});

describe("toSearchOrigin", () => {
  it("uses a located device position without a place", () => {
    const outcome = { kind: "located", position: POSITION, approximate: true } as const;
    expect(toSearchOrigin(outcome)).toEqual({ position: POSITION, approximate: true, place: null });
  });

  it("uses a found place, which is never approximate", () => {
    const outcome = { kind: "found", position: POSITION, label: "Dortmund" } as const;
    expect(toSearchOrigin(outcome)).toEqual({
      position: POSITION,
      approximate: false,
      place: "Dortmund",
    });
  });

  it.each([
    undefined,
    { kind: "denied", canAskAgain: false },
    { kind: "unavailable" },
    { kind: "permissionError" },
    { kind: "notFound" },
    { kind: "geocoderUnavailable" },
  ] as const)("has no origin for %j", (outcome) => {
    expect(toSearchOrigin(outcome)).toBeNull();
  });
});
