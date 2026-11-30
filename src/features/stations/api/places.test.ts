import { MAX_PLACE_RESULTS } from "../logic/placeSearch";
import { findPlaces } from "./places";

// These tests run against the real generated list, so they also guard its format.
describe("findPlaces (bundled list)", () => {
  it("finds a postcode", () => {
    const [dortmund, ...rest] = findPlaces("44137");
    expect(rest).toEqual([]);
    expect(dortmund.label).toBe("44137 Dortmund");
    expect(dortmund.lat).toBeCloseTo(51.5, 0); // the coordinates change with GeoNames updates
    expect(dortmund.lng).toBeCloseTo(7.5, 0);
  });

  it("finds a place by name, with or without umlaut spelling", () => {
    expect(findPlaces("München")).toEqual(findPlaces("muenchen"));
    expect(findPlaces("munchen")).toEqual(findPlaces("muenchen"));
    expect(findPlaces("muenchen")[0].label).toBe("München");
  });

  it.each(["Dortmund 44135", "44135 Dortmund"])("finds the combined input %j", (input) => {
    expect(findPlaces(input).map(({ label }) => label)).toEqual(["44135 Dortmund"]);
  });

  it("tells same-named places apart and caps the list", () => {
    const labels = findPlaces("Hausen").map(({ label }) => label);
    expect(labels).toHaveLength(MAX_PLACE_RESULTS);
    expect(new Set(labels).size).toBe(MAX_PLACE_RESULTS);
    expect(labels).toContain("Hausen (Landkreis Miltenberg)");
  });

  it("returns nothing for an unknown place", () => {
    expect(findPlaces("Atlantis")).toEqual([]);
  });

  it("returns nothing for empty input", () => {
    expect(findPlaces("  ")).toEqual([]);
  });
});
