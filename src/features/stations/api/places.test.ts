import { isCompanyName } from "../logic/parsePlaces";
import { MAX_PLACE_RESULTS } from "../logic/placeSearch";
import { findPlaces } from "./places";

type PlaceFile = { places: readonly (readonly [string, string, string, string, number, number])[] };
const { places } = require("../data/places-de.json") as PlaceFile;

// Rough bounding box of Germany, including its islands.
const GERMANY = { minLat: 47, maxLat: 56, minLng: 5, maxLng: 16 };
const MIN_PLACE_COUNT = 15000;

describe("places-de.json format", () => {
  it("has plenty of rows", () => {
    expect(places.length).toBeGreaterThan(MIN_PLACE_COUNT);
  });

  it("has well-formed rows", () => {
    const bad = places.filter(
      (row) =>
        row.length !== 6 ||
        !/^\d{5}$/.test(row[0]) ||
        row[1].trim() === "" ||
        !(row[4] >= GERMANY.minLat && row[4] <= GERMANY.maxLat) ||
        !(row[5] >= GERMANY.minLng && row[5] <= GERMANY.maxLng),
    );
    expect(bad.slice(0, 3)).toEqual([]);
  });
});

// These tests run against the real generated list, so they also guard its format.
describe("findPlaces (bundled list)", () => {
  it("finds a postcode", () => {
    const [dortmund, ...rest] = findPlaces("44137");
    expect(rest).toEqual([]);
    expect(dortmund.label).toBe("44137 Dortmund");
    expect(dortmund.lat).toBeCloseTo(51.5, 0); // the coordinates change with GeoNames updates
    expect(dortmund.lng).toBeCloseTo(7.5, 0);
  });

  it("does not show a company or authority among the first results of big cities", () => {
    for (const city of ["Köln", "Frankfurt"]) {
      const labels = findPlaces(city).map(({ label }) => label);
      expect(labels.filter(isCompanyName)).toEqual([]);
    }
  });

  it("keeps real villages that have no accuracy value in GeoNames", () => {
    expect(findPlaces("Brunnhartshausen")).toHaveLength(1);
    expect(findPlaces("Stuttgart Degerloch")).toHaveLength(1);
  });

  it("does not mix a postcode with another city", () => {
    expect(findPlaces("44137 München")).toEqual([]);
    expect(findPlaces("80331 munchen").map(({ label }) => label)).toEqual(["80331 München"]);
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
