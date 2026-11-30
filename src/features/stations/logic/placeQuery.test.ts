import { MIN_PLACE_QUERY_LENGTH, placeLocation, placeSearchOutcome } from "./placeQuery";
import type { PlaceResult } from "./placeSearch";

const ULM: PlaceResult = { label: "Ulm", lat: 48.4, lng: 9.99 };
const HAUSEN_A: PlaceResult = { label: "Hausen (Landkreis Miltenberg)", lat: 49.8, lng: 9.2 };
const HAUSEN_B: PlaceResult = { label: "Hausen, Bayern", lat: 49.1, lng: 11.5 };

describe("placeSearchOutcome", () => {
  it("does not search below the minimum length", () => {
    const find = jest.fn();
    expect(placeSearchOutcome("u", find)).toEqual({ kind: "tooShort" });
    expect(placeSearchOutcome("  u  ", find)).toEqual({ kind: "tooShort" });
    expect(placeSearchOutcome("", find)).toEqual({ kind: "tooShort" });
    expect(find).not.toHaveBeenCalled();
  });

  it("searches from the minimum length on, with the trimmed input", () => {
    const find = jest.fn().mockReturnValue([ULM]);
    expect("Ul".length).toBe(MIN_PLACE_QUERY_LENGTH);
    placeSearchOutcome("  Ul ", find);
    expect(find).toHaveBeenCalledWith("Ul");
  });

  it("is notFound without a hit", () => {
    expect(placeSearchOutcome("Xyz", () => [])).toEqual({ kind: "notFound" });
  });

  it("uses a single hit directly", () => {
    expect(placeSearchOutcome("Ulm", () => [ULM])).toEqual({ kind: "chosen", place: ULM });
  });

  it("offers several hits in the order of the search", () => {
    expect(placeSearchOutcome("Hausen", () => [HAUSEN_A, HAUSEN_B])).toEqual({
      kind: "choose",
      places: [HAUSEN_A, HAUSEN_B],
    });
  });

  it("is loadError if the search throws, not notFound", () => {
    const find = () => {
      throw new Error("list missing");
    };
    expect(placeSearchOutcome("Ulm", find)).toEqual({ kind: "loadError" });
  });
});

describe("placeLocation", () => {
  it("is a precise located result at the place", () => {
    expect(placeLocation(ULM)).toEqual({
      kind: "located",
      position: { lat: 48.4, lng: 9.99 },
      approximate: false,
    });
  });
});
